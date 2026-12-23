import {Router, type Request, type Response} from "express";

import {DocumentsService} from "@routes/documents/service.js";

import {getHasMore} from "@utils/getHasMore.js";

import {asyncHandler} from "@middleware/asyncHandler.js";
import {getAdmin} from "@middleware/auth.js";

import {pageLimitSchema} from "@schemas/pageLimitSchema.js";
import {idSchema} from "@schemas/idSchema.js";

import {successResponse} from "@responses/successResponse.js";

export const documentsRouter = Router();

documentsRouter.get('/', asyncHandler(async (req: Request, res: Response) => {
    const {page, limit} = pageLimitSchema.parse(req.query)

    const {data, total, skip} = await DocumentsService.getDocuments(page, limit)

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

documentsRouter.delete('/:id', getAdmin(), asyncHandler(async (req: Request, res: Response) => {
    const {id} = idSchema.parse(req.params)

    await DocumentsService.deleteDocument(id)

    return successResponse(res)
}))