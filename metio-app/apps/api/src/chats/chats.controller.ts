import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ChatsService } from './chats.service';
import {
  createDirectChatSchema,
  createGroupChatSchema,
  sendMessageSchema,
  type CreateDirectChatInput,
  type CreateGroupChatInput,
  type SendMessageInput,
} from './chats.dto';

@Controller('chats')
@UseGuards(JwtAuthGuard)
export class ChatsController {
  constructor(private readonly chats: ChatsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.chats.listChats(user.id);
  }

  @Post('direct')
  createDirect(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createDirectChatSchema))
    body: CreateDirectChatInput,
  ) {
    return this.chats.createDirect(user.id, body.userId);
  }

  @Post()
  createGroup(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createGroupChatSchema))
    body: CreateGroupChatInput,
  ) {
    return this.chats.createGroup(user.id, body.title, body.memberIds);
  }

  @Get(':chatId/messages')
  messages(
    @CurrentUser() user: AuthUser,
    @Param('chatId') chatId: string,
    @Query('after') after?: string,
  ) {
    return this.chats.listMessages(user.id, chatId, after);
  }

  @Post(':chatId/messages')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  send(
    @CurrentUser() user: AuthUser,
    @Param('chatId') chatId: string,
    @Body(new ZodValidationPipe(sendMessageSchema)) body: SendMessageInput,
  ) {
    return this.chats.sendMessage(
      user.id,
      chatId,
      body.body,
      body.clientMsgId,
    );
  }
}
