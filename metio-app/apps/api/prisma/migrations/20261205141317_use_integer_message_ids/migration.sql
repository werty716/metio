/*
  Warnings:

  - You are about to alter the column `last_read_id` on the `chat_members` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Int`.
  - The primary key for the `messages` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `messages` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Int`.
  - You are about to alter the column `reply_to_id` on the `messages` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Int`.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_chat_members" (
    "chat_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'MEMBER',
    "joined_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_read_id" INTEGER,
    "muted_until" DATETIME,

    PRIMARY KEY ("chat_id", "user_id"),
    CONSTRAINT "chat_members_chat_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "chats" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "chat_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_chat_members" ("chat_id", "joined_at", "last_read_id", "muted_until", "role", "user_id") SELECT "chat_id", "joined_at", "last_read_id", "muted_until", "role", "user_id" FROM "chat_members";
DROP TABLE "chat_members";
ALTER TABLE "new_chat_members" RENAME TO "chat_members";
CREATE INDEX "chat_members_user_id_idx" ON "chat_members"("user_id");
CREATE TABLE "new_messages" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "client_msg_id" TEXT,
    "chat_id" TEXT NOT NULL,
    "sender_id" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'TEXT',
    "body" TEXT NOT NULL,
    "reply_to_id" INTEGER,
    "edited_at" DATETIME,
    "deleted_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "messages_chat_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "chats" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "messages_reply_to_id_fkey" FOREIGN KEY ("reply_to_id") REFERENCES "messages" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_messages" ("body", "chat_id", "client_msg_id", "created_at", "deleted_at", "edited_at", "id", "kind", "reply_to_id", "sender_id") SELECT "body", "chat_id", "client_msg_id", "created_at", "deleted_at", "edited_at", "id", "kind", "reply_to_id", "sender_id" FROM "messages";
DROP TABLE "messages";
ALTER TABLE "new_messages" RENAME TO "messages";
CREATE UNIQUE INDEX "messages_client_msg_id_key" ON "messages"("client_msg_id");
CREATE INDEX "messages_chat_id_id_idx" ON "messages"("chat_id", "id");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
