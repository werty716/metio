import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma, type EmailToken, type User } from '@prisma/client';
import { Algorithm, hash, verify } from '@node-rs/argon2';
import { PrismaService } from '../prisma/prisma.service';
import { toAuthUser, type SessionMeta } from './auth.types';
import type {
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from './dto';
import { MailService } from './mail.service';
import { TokenService } from './token.service';
import { TurnstileService } from './turnstile.service';

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

const AVATAR_COLORS = [
  '#22D3EE',
  '#818CF8',
  '#F472B6',
  '#34D399',
  '#FBBF24',
  '#FB7185',
  '#A78BFA',
  '#2DD4BF',
];

function pickAvatarColor(email: string): string {
  let sum = 0;
  for (let i = 0; i < email.length; i += 1) sum = (sum + email.charCodeAt(i)) % 997;
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly mail: MailService,
    private readonly turnstile: TurnstileService,
  ) {}

  private get exposeDevTokens(): boolean {
    return process.env.NODE_ENV !== 'production';
  }

  async register(input: RegisterInput, meta: SessionMeta) {
    await this.turnstile.verify(input.turnstileToken, meta.ip ?? undefined);

    const existing = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Этот email уже зарегистрирован');
    }

    const passwordHash = await hash(input.password, {
      algorithm: Algorithm.Argon2id,
    });

    let user: User;
    try {
      user = await this.prisma.user.create({
        data: {
          email: input.email,
          passwordHash,
          displayName: input.displayName,
          avatarColor: pickAvatarColor(input.email),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Этот email уже зарегистрирован');
      }
      throw error;
    }

    const token = await this.issueEmailToken(user.id, 'verify_email', VERIFY_TTL_MS);
    const link = await this.mail.sendVerificationEmail(
      user.email,
      user.displayName,
      token,
    );

    return {
      message: 'Аккаунт создан. Проверьте почту, чтобы подтвердить email.',
      ...(this.exposeDevTokens ? { devToken: token, devLink: link } : {}),
    };
  }

  async verifyEmail(rawToken: string) {
    const record = await this.findEmailTokenIncludingUsed(rawToken, 'verify_email');

    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Ссылка недействительна или истекла');
    }

    // Ссылку могли открыть повторно (или сработал StrictMode) — если email
    // уже подтверждён, считаем это успехом, а не ошибкой.
    if (record.usedAt) {
      const user = await this.prisma.user.findUnique({
        where: { id: record.userId },
        select: { emailVerifiedAt: true },
      });

      if (user?.emailVerifiedAt) {
        return { message: 'Email уже подтверждён. Можно войти.' };
      }

      throw new BadRequestException('Ссылка уже использована');
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { emailVerifiedAt: now },
      }),
      this.prisma.emailToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      }),
      this.prisma.emailToken.updateMany({
        where: { userId: record.userId, type: 'verify_email', usedAt: null },
        data: { usedAt: now },
      }),
    ]);

    return { message: 'Email подтверждён. Теперь можно войти.' };
  }

  async login(input: LoginInput, meta: SessionMeta) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const passwordMatches = await verify(user.passwordHash, input.password).catch(
      () => false,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    if (!user.emailVerifiedAt) {
      throw new ForbiddenException(
        'Сначала подтвердите email — письмо уже отправлено при регистрации',
      );
    }

    const issued = await this.tokens.createSession(user.id, meta);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastSeenAt: new Date() },
    });

    return {
      accessToken: issued.accessToken,
      refreshToken: issued.refreshToken,
      refreshMaxAgeMs: issued.refreshMaxAgeMs,
      user: toAuthUser(user),
    };
  }

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) {
      throw new UnauthorizedException('Сессия не найдена');
    }

    const session = await this.prisma.session.findFirst({
      where: {
        refreshHash: this.tokens.hashToken(refreshToken),
        revokedAt: null,
      },
      include: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException('Сессия недействительна');
    }

    if (session.expiresAt.getTime() < Date.now()) {
      await this.prisma.session.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Сессия истекла');
    }

    const issued = await this.tokens.rotateSession(session.id, session.userId);

    return {
      accessToken: issued.accessToken,
      refreshToken: issued.refreshToken,
      refreshMaxAgeMs: issued.refreshMaxAgeMs,
      user: toAuthUser(session.user),
    };
  }

  async logout(
    refreshToken: string | undefined,
    accessToken?: string,
  ) {
    const OR: Prisma.SessionWhereInput[] = [];
    if (refreshToken) OR.push({ refreshHash: this.tokens.hashToken(refreshToken) });

    const payload = await this.tokens.tryVerifyAccess(accessToken);
    if (payload) OR.push({ id: payload.sid });

    if (OR.length > 0) {
      await this.prisma.session.updateMany({
        where: { OR, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  }

  async forgotPassword(email: string, turnstileToken: string | undefined, ip?: string) {
    await this.turnstile.verify(turnstileToken, ip);

    const user = await this.prisma.user.findUnique({ where: { email } });
    const response: { message: string; devToken?: string; devLink?: string } = {
      message: 'Если аккаунт существует, письмо со ссылкой отправлено.',
    };

    if (user) {
      const token = await this.issueEmailToken(user.id, 'reset_password', RESET_TTL_MS);
      const link = await this.mail.sendPasswordResetEmail(
        user.email,
        user.displayName,
        token,
      );
      if (this.exposeDevTokens) {
        response.devToken = token;
        response.devLink = link;
      }
    }

    return response;
  }

  async resetPassword(rawToken: string, password: string) {
    const record = await this.findEmailToken(rawToken, 'reset_password');

    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Ссылка недействительна или истекла');
    }

    const passwordHash = await hash(password, {
      algorithm: Algorithm.Argon2id,
    });
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      this.prisma.emailToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      }),
      this.prisma.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);

    return { message: 'Пароль изменён. Войдите с новым паролем.' };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Пользователь не найден');
    return toAuthUser(user);
  }

  async updateProfile(userId: string, input: UpdateProfileInput) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(input.displayName !== undefined
          ? { displayName: input.displayName }
          : {}),
        ...(input.avatarColor !== undefined
          ? { avatarColor: input.avatarColor }
          : {}),
      },
    });

    return toAuthUser(user);
  }

  async listSessions(userId: string, currentSessionId?: string) {
    const sessions = await this.prisma.session.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });

    return sessions.map((session) => ({
      id: session.id,
      userAgent: session.userAgent,
      ip: session.ip,
      createdAt: session.createdAt.toISOString(),
      expiresAt: session.expiresAt.toISOString(),
      current: session.id === currentSessionId,
    }));
  }

  async revokeSession(userId: string, sessionId: string) {
    const session = await this.prisma.session.findFirst({
      where: { id: sessionId, userId },
      select: { id: true },
    });

    if (!session) {
      throw new NotFoundException('Сессия не найдена');
    }

    await this.prisma.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
  }

  async searchUsers(userId: string, query: string) {
    const q = query.trim().toLowerCase();
    if (q.length < 2) {
      throw new BadRequestException('Введите хотя бы 2 символа');
    }

    // SQLite LIKE не делает Unicode-регистронезависимый поиск, поэтому
    // сравниваем имя и email в памяти: база пользователей MVP небольшая.
    const users = await this.prisma.user.findMany({
      where: { id: { not: userId } },
      orderBy: { displayName: 'asc' },
    });

    return users
      .filter(
        (user) =>
          user.displayName.toLowerCase().includes(q) ||
          user.email.toLowerCase().includes(q),
      )
      .slice(0, 20)
      .map(toAuthUser);
  }

  private async issueEmailToken(
    userId: string,
    type: string,
    ttlMs: number,
  ): Promise<string> {
    const token = this.tokens.randomToken(32);

    await this.prisma.emailToken.create({
      data: {
        userId,
        type,
        tokenHash: this.tokens.hashToken(token),
        expiresAt: new Date(Date.now() + ttlMs),
      },
    });

    return token;
  }

  private findEmailToken(
    rawToken: string,
    type: string,
  ): Promise<EmailToken | null> {
    return this.prisma.emailToken.findFirst({
      where: {
        tokenHash: this.tokens.hashToken(rawToken),
        type,
        usedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private findEmailTokenIncludingUsed(
    rawToken: string,
    type: string,
  ): Promise<EmailToken | null> {
    return this.prisma.emailToken.findFirst({
      where: {
        tokenHash: this.tokens.hashToken(rawToken),
        type,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
