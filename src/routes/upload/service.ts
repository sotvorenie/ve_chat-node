import fs from "node:fs/promises";
import path from "node:path";
import {db} from "@/config/db.js";
import {DocumentType} from "@/generated/prisma/enums.js";

import {ALLOWED_FILE_SUFFIX, FILES_DIRECTORY} from "@/config/config.js";

import {fileFormatException} from "@utils/httpExceptions.js";
import {createUrl} from "@utils/createUrl.js";

const EXT_TO_TYPE: Record<string, DocumentType> = {
    '.pdf': DocumentType.PDF,
    '.txt': DocumentType.TXT,
    '.docx': DocumentType.DOCX,
}

export const UploadService = {
    async uploadFiles(
        files: Express.Multer.File[],
        name: string,
    ) {
        await fs.mkdir(FILES_DIRECTORY, {recursive: true})

        const prepared = files.flatMap(file => {
            const ext = path.parse(file.filename).ext
            const type = EXT_TO_TYPE[ext.toLowerCase()]
            if (!type || !ALLOWED_FILE_SUFFIX.has(ext.toLowerCase())) return []
            return [{ file, type }]
        })
        if (!prepared.length) throw fileFormatException

        return await Promise.all(prepared.map(async ({file, type}) => {
            const targetFilePath = path.join(FILES_DIRECTORY, file.filename)
            const url = createUrl(targetFilePath)
            const formattedName = name.trim()

            await Promise.all([
                fs.rename(file.path, targetFilePath),
                db.document.create({
                    data: {
                        name: formattedName,
                        url,
                        type,
                        size: file.size,
                    },
                })
            ])
            return createUrl(targetFilePath)
        }))
    },
}