export interface User {
  id: string;
  name: string;
  email?: string;
  color: string;
  online?: boolean;
  lastSeen?: string;
}

export interface ChatLastMessage {
  sender?: string;
  text: string;
  at: string;
}

export interface Chat {
  id: string;
  type: 'group' | 'direct';
  title: string;
  members: User[];
  ownerId?: string;
  unread: number;
  muted?: boolean;
  pinned?: boolean;
  lastMessage?: ChatLastMessage;
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface MessageReply {
  name: string;
  text: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  at: string;
  status?: MessageStatus;
  replyTo?: MessageReply;
  system?: boolean;
}

export interface CallRecord {
  id: string;
  chatId: string;
  userId: string;
  direction: 'incoming' | 'outgoing';
  status: 'answered' | 'missed' | 'declined';
  at: string;
  duration: number;
}

export type CallPhase = 'ringing' | 'active' | 'ended';

export interface ActiveCall {
  chat: Chat;
  direction: 'incoming' | 'outgoing';
  phase: CallPhase;
  startedAt: number;
}

export interface ToastItem {
  id: string;
  text: string;
  tone?: 'default' | 'success' | 'danger';
}
