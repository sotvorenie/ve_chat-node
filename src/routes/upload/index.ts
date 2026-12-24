import {Router, type Request, type Response} from "express";
import multer from "multer";

import {UploadService} from "@routes/upload/service.js";

import {getAdmin} from "@middleware/auth.js";
import {uploadStorage} from "@middleware/uploadStorage.js";
import {asyncHandler} from "@middleware/asyncHandler.js";

import {emptyFilesDataException} from "@utils/httpExceptions.js";

import {nameSchema} from "@schemas/nameSchema.js";

export const uploadRouter = Router();
uploadRouter.use(getAdmin())

const upload = multer({storage: uploadStorage})

uploadRouter.post(
    '/documents',
    upload.fields([
        {name: 'files'},
    ]),
    asyncHandler(async (req: Request, res: Response) => {
        const {name} = nameSchema.parse(req.body)

        const uploaded = req.files as Record<string, Express.Multer.File[]> | undefined
        const files = uploaded?.files
        if (!files?.length) throw emptyFilesDataException

        const newDocuments = await UploadService.uploadFiles(files, name)

        res.status(201).json({
            data: newDocuments,
        })
    })
)