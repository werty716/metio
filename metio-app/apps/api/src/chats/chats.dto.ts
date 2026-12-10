import { z } from 'zod';

export const createDirectChatSchema = z.object({
  userId: z.string().uuid('Некорректный пользователь'),
});

export const createGroupChatSchema = z.object({
  title: z.string().trim().min(1, 'Укажите название').max(80),
  memberIds: z
    .array(z.string().uuid('Некорректный пользователь'))
    .min(1, 'Выберите хотя бы одного участника')
    .max(50, 'Слишком много участников'),
});

export const sendMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Сообщение не может быть пустым')
    .max(4000, 'Сообщение слишком длинное'),
  clientMsgId: z.string().min(1).max(64).optional(),
});

export type CreateDirectChatInput = z.infer<typeof createDirectChatSchema>;
export type CreateGroupChatInput = z.infer<typeof createGroupChatSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
