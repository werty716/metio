import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type ChatWithRelations = Prisma.ChatGetPayload<{
  include: {
    members: { include: { user: true } };
    messages: true;
  };
}>;

interface ChatMemberResponse {
  userId: string;
  displayName: string;
  avatarColor: string;
  role: 'owner' | 'admin' | 'member';
  lastSeenAt: string | null;
}

export interface ChatResponse {
  id: string;
  type: 'direct' | 'group';
  title: string | null;
  createdAt: string;
  ownerId: string | null;
  members: ChatMemberResponse[];
  lastMessage: MessageResponse | null;
  unread: number;
}

export interface MessageResponse {
  id: string;
  chatId: string;
  senderId: string | null;
  kind: 'text' | 'system';
  body: string;
  createdAt: string;
}

const CHAT_INCLUDE = {
  members: { include: { user: true }, orderBy: { joinedAt: 'asc' } },
  messages: { where: { deletedAt: null }, orderBy: { id: 'desc' }, take: 1 },
} satisfies Prisma.ChatInclude;

@Injectable()
export class ChatsService {
  constructor(private readonly prisma: PrismaService) {}

  async listChats(userId: string): Promise<ChatResponse[]> {
    const memberships = await this.prisma.chatMember.findMany({
      where: { userId },
      include: { chat: { include: CHAT_INCLUDE } },
    });

    const chats = await Promise.all(
      memberships.map(async (membership) => {
        const unread = await this.countUnread(
          membership.chatId,
          userId,
          membership.lastReadId,
        );
        return this.toChatResponse(membership.chat, userId, unread);
      }),
    );

    return chats.sort((a, b) => {
      const left = a.lastMessage?.createdAt ?? a.createdAt;
      const right = b.lastMessage?.createdAt ?? b.createdAt;
      return new Date(right).getTime() - new Date(left).getTime();
    });
  }

  async createDirect(userId: string, otherId: string): Promise<ChatResponse> {
    if (userId === otherId) {
      throw new BadRequestException('Нельзя начать чат с самим собой');
    }

    const other = await this.prisma.user.findUnique({
      where: { id: otherId },
      select: { id: true },
    });
    if (!other) throw new NotFoundException('Пользователь не найден');

    const candidates = await this.prisma.chat.findMany({
      where: {
        type: 'DIRECT',
        AND: [
          { members: { some: { userId } } },
          { members: { some: { userId: otherId } } },
        ],
      },
      include: CHAT_INCLUDE,
    });

    const existing = candidates.find((chat) => chat.members.length === 2);
    if (existing) {
      const membership = await this.prisma.chatMember.findUnique({
        where: { chatId_userId: { chatId: existing.id, userId } },
      });
      const unread = await this.countUnread(
        existing.id,
        userId,
        membership?.lastReadId ?? null,
      );
      return this.toChatResponse(existing, userId, unread);
    }

    const created = await this.prisma.chat.create({
      data: {
        type: 'DIRECT',
        createdById: userId,
        members: {
          create: [
            { userId, role: 'MEMBER' },
            { userId: otherId, role: 'MEMBER' },
          ],
        },
      },
      include: CHAT_INCLUDE,
    });

    return this.toChatResponse(created, userId, 0);
  }

  async createGroup(
    userId: string,
    title: string,
    memberIds: string[],
  ): Promise<ChatResponse> {
    const ids = [...new Set(memberIds)].filter((id) => id !== userId);
    if (ids.length === 0) {
      throw new BadRequestException('Выберите хотя бы одного участника');
    }

    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    if (users.length !== ids.length) {
      throw new BadRequestException('Некоторые пользователи не найдены');
    }

    const created = await this.prisma.chat.create({
      data: {
        type: 'GROUP',
        title,
        createdById: userId,
        members: {
          create: [
            { userId, role: 'OWNER' },
            ...ids.map((id) => ({ userId: id, role: 'MEMBER' as const })),
          ],
        },
      },
      include: CHAT_INCLUDE,
    });

    return this.toChatResponse(created, userId, 0);
  }

  async listMessages(
    userId: string,
    chatId: string,
    afterRaw?: string,
  ): Promise<MessageResponse[]> {
    const membership = await this.requireMembership(chatId, userId);

    let after: number | undefined;
    if (afterRaw !== undefined && afterRaw !== '') {
      const parsed = Number(afterRaw);
      if (!Number.isInteger(parsed) || parsed < 0) {
        throw new BadRequestException('Некорректный параметр after');
      }
      after = parsed;
    }

    const messages =
      after === undefined
        ? (
            await this.prisma.message.findMany({
              where: { chatId, deletedAt: null },
              orderBy: { id: 'desc' },
              take: 100,
            })
          ).reverse()
        : await this.prisma.message.findMany({
            where: { chatId, deletedAt: null, id: { gt: after } },
            orderBy: { id: 'asc' },
            take: 100,
          });

    const latest = messages.at(-1);
    if (latest && latest.id !== membership.lastReadId) {
      await this.prisma.chatMember.update({
        where: { chatId_userId: { chatId, userId } },
        data: { lastReadId: latest.id },
      });
    }

    return messages.map((message) => this.toMessageResponse(message));
  }

  async sendMessage(
    userId: string,
    chatId: string,
    body: string,
    clientMsgId?: string,
  ): Promise<MessageResponse> {
    await this.requireMembership(chatId, userId);

    if (clientMsgId) {
      const existing = await this.prisma.message.findUnique({
        where: { clientMsgId },
      });
      if (existing && existing.chatId === chatId) {
        return this.toMessageResponse(existing);
      }
    }

    const message = await this.prisma.message.create({
      data: { chatId, senderId: userId, body, clientMsgId },
    });

    await this.prisma.chatMember.update({
      where: { chatId_userId: { chatId, userId } },
      data: { lastReadId: message.id },
    });

    return this.toMessageResponse(message);
  }

  private async requireMembership(chatId: string, userId: string) {
    const membership = await this.prisma.chatMember.findUnique({
      where: { chatId_userId: { chatId, userId } },
    });
    if (!membership) {
      throw new ForbiddenException('Нет доступа к этому чату');
    }
    return membership;
  }

  private countUnread(
    chatId: string,
    userId: string,
    lastReadId: number | null,
  ): Promise<number> {
    return this.prisma.message.count({
      where: {
        chatId,
        deletedAt: null,
        senderId: { not: userId },
        ...(lastReadId ? { id: { gt: lastReadId } } : {}),
      },
    });
  }

  private toChatResponse(
    chat: ChatWithRelations,
    viewerId: string,
    unread: number,
  ): ChatResponse {
    const members: ChatMemberResponse[] = chat.members.map((member) => ({
      userId: member.userId,
      displayName: member.user.displayName,
      avatarColor: member.user.avatarColor,
      role: member.role.toLowerCase() as ChatMemberResponse['role'],
      lastSeenAt: member.user.lastSeenAt?.toISOString() ?? null,
    }));

    const other = members.find((member) => member.userId !== viewerId);
    const title = chat.type === 'GROUP' ? chat.title : (other?.displayName ?? null);
    const last = chat.messages.at(0);

    return {
      id: chat.id,
      type: chat.type === 'GROUP' ? 'group' : 'direct',
      title,
      createdAt: chat.createdAt.toISOString(),
      ownerId: chat.createdById,
      members,
      lastMessage: last ? this.toMessageResponse(last) : null,
      unread,
    };
  }

  private toMessageResponse(message: {
    id: number;
    chatId: string;
    senderId: string | null;
    kind: 'TEXT' | 'SYSTEM';
    body: string;
    createdAt: Date;
  }): MessageResponse {
    return {
      id: String(message.id),
      chatId: message.chatId,
      senderId: message.senderId,
      kind: message.kind === 'SYSTEM' ? 'system' : 'text',
      body: message.body,
      createdAt: message.createdAt.toISOString(),
    };
  }
}
