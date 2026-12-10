import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload, SessionMeta } from './auth.types';

export const REFRESH_COOKIE = 'metio_rt';

interface IssuedSession {
  sessionId: string;
  accessToken: string;
  refreshToken: string;
  refreshMaxAgeMs: number;
}

@Injectable()
export class TokenService {
  private readonly refreshTtlDays: number;
  private readonly isProduction: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {
    this.refreshTtlDays = Number(this.config.get('REFRESH_TTL_DAYS') ?? 30);
    this.isProduction = this.config.get('NODE_ENV') === 'production';
  }

  randomToken(bytes = 32): string {
    return randomBytes(bytes).toString('base64url');
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  signAccess(userId: string, sessionId: string): Promise<string> {
    const payload: JwtPayload = {
      sub: userId,
      sid: sessionId,
      typ: 'access',
      jti: randomUUID(),
    };
    return this.jwt.signAsync(payload);
  }

  async tryVerifyAccess(token: string | undefined): Promise<JwtPayload | null> {
    if (!token) return null;
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      return payload.typ === 'access' ? payload : null;
    } catch {
      return null;
    }
  }

  async createSession(
    userId: string,
    meta: SessionMeta,
  ): Promise<IssuedSession> {
    const refreshToken = this.randomToken(48);
    const refreshMaxAgeMs = this.refreshTtlDays * 24 * 60 * 60 * 1000;

    const session = await this.prisma.session.create({
      data: {
        userId,
        refreshHash: this.hashToken(refreshToken),
        userAgent: meta.userAgent?.slice(0, 400) ?? null,
        ip: meta.ip?.slice(0, 64) ?? null,
        expiresAt: new Date(Date.now() + refreshMaxAgeMs),
      },
    });

    const accessToken = await this.signAccess(userId, session.id);

    return { sessionId: session.id, accessToken, refreshToken, refreshMaxAgeMs };
  }

  async rotateSession(
    sessionId: string,
    userId: string,
  ): Promise<IssuedSession> {
    const refreshToken = this.randomToken(48);
    const refreshMaxAgeMs = this.refreshTtlDays * 24 * 60 * 60 * 1000;

    await this.prisma.session.update({
      where: { id: sessionId },
      data: {
        refreshHash: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshMaxAgeMs),
      },
    });

    const accessToken = await this.signAccess(userId, sessionId);

    return { sessionId, accessToken, refreshToken, refreshMaxAgeMs };
  }

  setRefreshCookie(
    res: Response,
    token: string,
    maxAgeMs: number,
  ): void {
    res.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: 'lax',
      path: '/api/auth',
      maxAge: maxAgeMs,
    });
  }

  clearRefreshCookie(res: Response): void {
    res.clearCookie(REFRESH_COOKIE, {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: 'lax',
      path: '/api/auth',
    });
  }
}
