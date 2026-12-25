import path from "node:path";
import { db } from "@/config/db.js";
import { DocumentStatus } from "@/generated/prisma/enums.js";

import { FILES_DIRECTORY } from "@/config/config.js";

import {formatPath} from "@utils/formatPath.js";

import { parseDocument } from "@services/rag/documentParseService.js";
import { getTextChunks } from "@services/rag/textChunkService.js";
import { EmbeddingsService } from "@services/rag/embeddingsService.js";
import { QdrantService } from "@services/rag/qdrantService.js";

type DocumentStage = 'PARSING' | 'CHUNKING' | 'EMBEDDING' | 'SAVING';

const notifyDocumentProgress = async (
    documentId: number,
) => {
    await db.$executeRaw`
        SELECT pg_notify(
            'documents_progress',
            ${String(documentId)}
        )
    `
}

const updateProgress = async (
    documentId: number,
    stage: DocumentStage,
) => {
    await db.document.update({
        where: {
            id: documentId,
        },
        data: {
            stage,
        },
    })
    await notifyDocumentProgress(documentId)
}

export const processingDocument = async (documentId: number) => {
    const document = await db.document.findUnique({
        where: {
            id: documentId,
        },
    })
    if (!document) return

    try {
        const filePath = path.join(FILES_DIRECTORY, path.basename(formatPath(document.url)))

        await updateProgress(document.id, 'PARSING')
        const text = await parseDocument(filePath)

        await updateProgress(document.id, 'CHUNKING')
        const chunks = getTextChunks(text)

        await updateProgress(document.id, 'EMBEDDING')
        const embeddings = await EmbeddingsService.getEmbeddings(chunks)

        await updateProgress(document.id, 'SAVING')
        await QdrantService.saveChunks(document.id, chunks, embeddings)

        await db.document.update({
            where: {
                id: document.id,
            },
            data: {
                status: DocumentStatus.COMPLETED,
                stage: null,
                error: null,
            },
        })
        await notifyDocumentProgress(document.id)
    } catch (err) {
        await db.document.update({
            where: {
                id: document.id,
            },
            data: {
                status: DocumentStatus.FAILED,
                stage: null,
                error: err instanceof Error ? err.message : 'Unknown error',
            },
        })
        await notifyDocumentProgress(document.id)
        throw err
    }
}