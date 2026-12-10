export const API_VERSION = '0.1.0';

export type ChatType = 'direct' | 'group';
export type MemberRole = 'owner' | 'admin' | 'member';
export type MessageKind = 'text' | 'system';
export type CallStatus = 'ringing' | 'active' | 'ended' | 'declined' | 'missed';

export interface UserDTO {
  id: string;
  email: string;
  displayName: string;
  avatarColor: string;
  emailVerified: boolean;
  lastSeenAt: string | null;
  createdAt: string;
}

export interface AuthResponseDTO {
  accessToken: string;
  user: UserDTO;
}

export interface SessionDTO {
  id: string;
  userAgent: string | null;
  ip: string | null;
  createdAt: string;
  expiresAt: string;
  current: boolean;
}

export interface ChatMemberDTO {
  userId: string;
  displayName: string;
  role: MemberRole;
  joinedAt: string;
  lastReadId: string | null;
  mutedUntil: string | null;
}

export interface MessageDTO {
  id: string;
  chatId: string;
  senderId: string | null;
  kind: MessageKind;
  body: string;
  replyToId: string | null;
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
}

export interface ChatDTO {
  id: string;
  type: ChatType;
  title: string | null;
  createdAt: string;
  members: ChatMemberDTO[];
  lastMessage?: MessageDTO | null;
  unread?: number;
}

export interface CallDTO {
  id: string;
  chatId: string;
  initiatorId: string;
  status: CallStatus;
  startedAt: string;
  answeredAt: string | null;
  endedAt: string | null;
}

export const WS_EVENTS = {
  messageSend: 'message.send',
  messageCreated: 'message.created',
  messageUpdated: 'message.updated',
  messageDeleted: 'message.deleted',
  messageRead: 'message.read',
  typing: 'typing',
  presence: 'presence',
  callInvite: 'call.invite',
  callIncoming: 'call.incoming',
  callAccept: 'call.accept',
  callAccepted: 'call.accepted',
  callDecline: 'call.decline',
  callEnd: 'call.end',
  callEnded: 'call.ended',
  rtcOffer: 'rtc.offer',
  rtcAnswer: 'rtc.answer',
  rtcIce: 'rtc.ice',
} as const;

export type WsEvent = (typeof WS_EVENTS)[keyof typeof WS_EVENTS];
