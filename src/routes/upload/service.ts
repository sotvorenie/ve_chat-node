import fs from "node:fs/promises";
import path from "node:path";
import {db} from "@/config/db.js";
import {DocumentStatus, DocumentType} from "@/generated/prisma/enums.js";

import {ALLOWED_FILE_SUFFIX, FILES_DIRECTORY} from "@/config/config.js";

import {parseDocument} from "@services/rag/documentParseService.js";
import {getTextChunks} from "@services/rag/textChunkService.js";
import {EmbeddingsService,} from "@services/rag/embeddingsService.js";
import {QdrantService} from "@services/rag/qdrantService.js";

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

        const results = []
        for (const {file, type} of prepared) {
            const targetFilePath = path.join(FILES_DIRECTORY, file.filename)
            const url = createUrl(targetFilePath)
            const formattedName = name.trim()

            let newDocumentData
            try {

                await fs.rename(file.path, targetFilePath)

                newDocumentData = await db.document.create({
                    data: {
                        name: formattedName,
                        url,
                        type,
                        size: file.size,
                    },
                    select: {
                        id: true,
                    },
                })

                await db.document.update({
                    where: {
                        id: newDocumentData.id
                    },
                    data: {
                        status: DocumentStatus.PROCESSING,
                    },
                })

                const text = await parseDocument(targetFilePath)
                const chunks = getTextChunks(text)
                const embeddings = await EmbeddingsService.getEmbeddings(
                    chunks,
                    (progress) => {
                        console.log(progress)
                    }
                )

                await QdrantService.saveChunks(newDocumentData.id, chunks, embeddings)

                await db.document.update({
                    where: {
                        id: newDocumentData.id
                    },
                    data: {
                        status: DocumentStatus.COMPLETED,
                    },
                })

                results.push(createUrl(targetFilePath))
            } catch (err) {
                if (!newDocumentData?.id) throw err

                await db.document.update({
                    where: {
                        id: newDocumentData.id
                    },
                    data: {
                        status: DocumentStatus.FAILED,
                    },
                })
                throw err
            }
        }

        return results
    },
}