import {Router, type Request, type Response} from "express";

import {ChatsService} from "@routes/chats/service.js";
import {messageSchema, searchSchema} from "@routes/chats/schemas.js";

import {asyncHandler} from "@middleware/asyncHandler.js";
import {getUser} from "@middleware/auth.js";

import {pageLimitSchema} from "@schemas/pageLimitSchema.js";
import {idSchema} from "@schemas/idSchema.js";

import {successResponse} from "@responses/successResponse.js";

export const chatsRouter = Router();

chatsRouter.get('/', getUser(), asyncHandler(async (req: Request, res: Response) => {
    const {page, limit, search} = pageLimitSchema.extend(searchSchema.shape).parse(req.query)
    const userId = req.user!.id

    const {chats, total, hasMore} = await ChatsService.getChats(
        userId,
        page,
        limit,
        search,
    )

    res.json({
        data: chats,
        meta: {
            page,
            limit,
            total,
            hasMore,
        },
    })
}))

chatsRouter.post('/', getUser(), asyncHandler(async (req: Request, res: Response) => {
    const {message} = messageSchema.parse(req.body)
    const userId = req.user!.id

    const {chatId, chatTitle} = await ChatsService.createChat(
        userId,
        message,
    )

    res.json({
        data: {
            chatId,
            chatTitle,
        },
    })
}))

chatsRouter.get('/:id/messages', getUser(), asyncHandler(async (req: Request, res: Response) => {
    const {id} = idSchema.parse(req.params)
    const {page, limit} = pageLimitSchema.parse(req.query)

    const {messages, total, hasMore} = await ChatsService.getMessages(id, page, limit)

    res.json({
        data: messages,
        meta: {
            page,
            limit,
            total,
            hasMore,
        },
    })
}))

chatsRouter.post('/chats/:id/message', getUser(), asyncHandler(async (req: Request, res: Response) => {
    const {id} = idSchema.parse(req.params)
    const {message} = messageSchema.parse(req.body)

    const newMessage = await ChatsService.createMessage(
        id,
        message,
        'USER',
    )

    res.json({
        data: newMessage,
    })
}))

chatsRouter.delete('/chats/:id', getUser(), asyncHandler(async (req: Request, res: Response) => {
    const {id} = idSchema.parse(req.params)

    await ChatsService.deleteChat(id)

    successResponse(res)
}))