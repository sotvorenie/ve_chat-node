import {Router, type Request, type Response} from "express";
import multer from "multer";

import {UploadService} from "@routes/upload/service.js";

import {getAdmin} from "@middleware/auth.js";
import {uploadStorage} from "@middleware/uploadStorage.js";
import {asyncHandler} from "@middleware/asyncHandler.js";

import {emptyFileDataException} from "@utils/httpExceptions.js";

import {nameSchema} from "@schemas/nameSchema.js";

export const uploadRouter = Router();
uploadRouter.use(getAdmin())

const upload = multer({storage: uploadStorage})

uploadRouter.post(
    '/document',
    upload.fields([
        {name: 'file', maxCount: 1},
    ]),
    asyncHandler(async (req: Request, res: Response) => {
        const {name} = nameSchema.parse(req.body)

        const uploaded = req.files as Record<string, Express.Multer.File[]> | undefined
        const file = uploaded?.file?.[0]
        if (!file) throw emptyFileDataException

        const newDocument = await UploadService.uploadFile(file, name)

        res.status(201).json({
            data: newDocument,
        })
    })
)