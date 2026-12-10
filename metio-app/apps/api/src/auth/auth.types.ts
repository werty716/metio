import type { User } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  sid: string;
  typ: 'access';
  jti: string;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  avatarColor: string;
  emailVerified: boolean;
  lastSeenAt: string | null;
  createdAt: string;
}

export interface SessionMeta {
  userAgent?: string | null;
  ip?: string | null;
}

export function toAuthUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    avatarColor: user.avatarColor,
    emailVerified: user.emailVerifiedAt !== null,
    lastSeenAt: user.lastSeenAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}
