import {Router, type Request, type Response, type NextFunction} from "express";
import fs from "node:fs";
import {db} from "@/config/db.js";
import {DocumentStatus} from "@/generated/prisma/enums.js";

import type {DocumentEvent} from "@/types/document.js";

import {getHasMore} from "@utils/getHasMore.js";
import {emptyDocumentException} from "@utils/httpExceptions.js";

import {DocumentsService} from "@routes/documents/service.js";
import {filtersSchema} from "@routes/documents/schemas.js";

import {asyncHandler} from "@middleware/asyncHandler.js";
import {getAdmin} from "@middleware/auth.js";

import {DocumentEventsService} from "@services/DocumentEventService.js";

import {pageLimitSchema} from "@schemas/pageLimitSchema.js";
import {idSchema} from "@schemas/idSchema.js";
import {nameSchema} from "@schemas/nameSchema.js";

import {successResponse} from "@responses/successResponse.js";

export const documentsRouter = Router();

documentsRouter.get('/', asyncHandler(async (req: Request, res: Response) => {
    const {page, limit, search, type, sort_by} = pageLimitSchema.extend(filtersSchema.shape).parse(req.query)

    const {data, total, skip} = await DocumentsService.getDocuments(
        page,
        limit,
        {
            search,
            type,
            sort_by,
        },
    )

    res.json({
        data,
        meta: {
            page,
            limit,
            total,
            hasMore: getHasMore(skip, limit, total),
        }
    })
}))

documentsRouter.get('/:id/events', getAdmin(), asyncHandler(async (req: Request, res: Response) => {
    const { id } = idSchema.parse(req.params)

    const document = await db.document.findUnique({
        where: {
            id,
        },
        select: {
            id: true,
            status: true,
            stage: true,
            error: true,
        },
    })

    if (!document) throw emptyDocumentException

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache, no-transform')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')
    res.flushHeaders()

    let unsubscribe = () => {}
    let isClosed = false

    const closeConnection = () => {
        if (isClosed) return

        isClosed = true
        unsubscribe()

        if (!res.writableEnded) {
            res.end()
        }
    }

    const sendEvent = (document: DocumentEvent) => {
        if (isClosed) return

        res.write(`event: document-progress\n` + `data: ${JSON.stringify(document)}\n\n`)
    }

    sendEvent(document)

    if (document.status === DocumentStatus.COMPLETED || document.status === DocumentStatus.FAILED) {
        return closeConnection()
    }

    unsubscribe = DocumentEventsService.subscribe(id, (updatedDocument) => {
        sendEvent(updatedDocument)

        if (updatedDocument.status === DocumentStatus.COMPLETED || updatedDocument.status === DocumentStatus.FAILED) {
            closeConnection()
        }
    })

    res.on('close', closeConnection)
}))

documentsRouter.delete('/:id', getAdmin(), asyncHandler(async (req: Request, res: Response) => {
    const {id} = idSchema.parse(req.params)

    await DocumentsService.deleteDocument(id)

    return successResponse(res)
}))

documentsRouter.patch('/:id/name', getAdmin(), asyncHandler(async (req: Request, res: Response) => {
    const {id} = idSchema.parse(req.params)
    const {name} = nameSchema.parse(req.body)

    await DocumentsService.updateName(id, name)

    successResponse(res)
}))

documentsRouter.get('/:id/download', asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { id } = idSchema.parse(req.params)

    const {fileName, filePath, fileSize} = await DocumentsService.getDocumentInfoForDownload(id)

    res.setHeader("Content-Type", "application/octet-stream")
    res.setHeader("Content-Length", fileSize)
    res.setHeader(
        "Content-Disposition",
        `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`
    )

    const stream = fs.createReadStream(filePath)

    stream.on("error", err => {
        if (!res.headersSent) {
            next(err)
        } else {
            res.destroy(err)
        }
    })

    stream.pipe(res)
}))