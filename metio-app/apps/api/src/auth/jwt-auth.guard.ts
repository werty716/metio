import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { toAuthUser, type AuthUser, type JwtPayload } from './auth.types';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  sessionId?: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Требуется авторизация');
    }

    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(
        header.slice(7).trim(),
      );

      if (payload.typ !== 'access') {
        throw new Error('wrong token type');
      }

      const session = await this.prisma.session.findUnique({
        where: { id: payload.sid },
        select: { id: true, revokedAt: true, expiresAt: true },
      });

      if (
        !session ||
        session.revokedAt !== null ||
        session.expiresAt.getTime() < Date.now()
      ) {
        throw new Error('session revoked');
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user) throw new Error('user not found');

      request.user = toAuthUser(user);
      request.sessionId = payload.sid;
      return true;
    } catch {
      throw new UnauthorizedException('Сессия истекла, войдите заново');
    }
  }
}
