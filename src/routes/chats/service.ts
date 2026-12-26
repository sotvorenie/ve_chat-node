import {db} from "@/config/db.js";
import type {ChatWhereInput} from "@/generated/prisma/models/Chat.js";
import type {MessageWhereInput} from "@/generated/prisma/models/Message.js";
import type {MessageRole} from "@/generated/prisma/enums.js";

import {getSkip} from "@utils/getSkip.js";
import {getHasMore} from "@utils/getHasMore.js";
import {emptyChatTitleException} from "@utils/httpExceptions.js";

import {chatSelect} from "@selects/chatSelect.js";
import {messageSelect} from "@selects/messageSelect.js";

export const ChatsService = {
    async getChats(
        userId: number,
        page: number = 1,
        limit: number = 21,
        search?: string,
    ) {
        const skip = getSkip(page, limit)

        const where = {
            userId,
            ...(search && {
                title: {
                    contains: search,
                    mode: 'insensitive' as const,
                },
            })
        } as ChatWhereInput

        const [chats, total] = await Promise.all([
            db.chat.findMany({
                where,
                skip,
                take: limit,
                orderBy: {
                    updatedAt: 'desc',
                },
                select: chatSelect,
            }),
            db.chat.count({where}),
        ])

        return {
            chats,
            total,
            hasMore: getHasMore(skip, limit, total),
        }
    },

    async getMessages(
        chatId: number,
        page: number = 1,
        limit: number = 21,
    ) {
        const skip = getSkip(page, limit)

        const where = {
            chatId,
        } as MessageWhereInput

        const [messages, total] = await Promise.all([
            db.message.findMany({
                where,
                skip,
                take: limit,
                orderBy: {
                    createdAt: 'desc',
                },
                select: messageSelect,
            }),
            db.message.count({where}),
        ])

        return {
            messages,
            total,
            hasMore: getHasMore(skip, limit, total),
        }
    },

    async createChat(
        userId: number,
        message: string,
    ) {
        let response
        try {
            response = await fetch("http://localhost:1235/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model: "gemma",
                    messages: [
                        {
                            role: "system",
                            content: `
                            Ты генерируешь короткие названия чатов.
                            Название должно отражать суть сообщения.
                            От 2 до 6 слов.
                            Отвечай только названием, без кавычек и пояснений.
                        `,
                        },
                        {
                            role: "user",
                            content: message,
                        },
                    ],
                    temperature: 0.3,
                    max_tokens: 30,
                }),
            })
        } catch {
            throw emptyChatTitleException
        }
        if (!response.ok) {
            const error = await response.text()
            console.error("Bionic API error:", error)
            throw emptyChatTitleException
        }

        const data = await response!.json()
        const chatTitle: string = data.choices[0].message.content
        if (!chatTitle) throw emptyChatTitleException

        const newChat = await db.chat.create({
            data: {
                userId,
                title: chatTitle,
            },
            select: {
                id: true,
            },
        })

        await this.createMessage(
            newChat.id,
            message,
            'USER',
        )

        return {
            chatId: newChat.id,
            chatTitle,
        }
    },

    async createMessage(
        chatId: number,
        message: string,
        role: MessageRole
    ) {
        return db.message.create({
            data: {
                role,
                content: message,
                chatId,
            },
        })
    },

    async deleteChat(
        chatId: number,
    ) {
        await db.chat.delete({
            where: {
                id: chatId,
            },
        })
    },
}