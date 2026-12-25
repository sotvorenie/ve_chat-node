import {db} from "@/config/db.js";
import type {DocumentOrderByWithRelationInput, DocumentWhereInput} from "@/generated/prisma/models/Document.js";
import {DocumentStatus} from "@/generated/prisma/enums.js";

import type {SortBy} from "@/types/filters.js";

import {getSkip} from "@utils/getSkip.js";
import {formatPath} from "@utils/formatPath.js";
import {emptyDocumentException} from "@utils/httpExceptions.js";
import {deletePath} from "@utils/deletePath.js";

import type {Filters} from "@routes/documents/schemas.js";

import {QdrantService} from "@services/rag/QdrantService.js";

import {documentSelect} from "@selects/documentSelect.js";

export const DocumentsService = {
    async getDocuments(
        page: number = 1,
        limit: number = 21,
        filters: Filters,
    ) {
        const skip = getSkip(page, limit)

        const where = {
            status: DocumentStatus.COMPLETED,
            ...(filters.search && {
                name: {
                    contains: filters.search,
                    mode: 'insensitive' as const,
                },
            }),
            ...(filters.type && {
                type: filters.type,
            }),
        } as DocumentWhereInput

        const ORDER_BY: Record<SortBy, DocumentOrderByWithRelationInput> = {
            old: { createdAt: 'asc' },
            new: { createdAt: 'desc' },
            heavy: { size: 'desc' },
            light: { size: 'asc' },
        }
        const orderBy = filters.sort_by ? ORDER_BY[filters.sort_by] : ORDER_BY.new

        const [files, total] = await Promise.all([
            db.document.findMany({
                where,
                skip,
                take: limit,
                orderBy,
                select: documentSelect,
            }),
            db.document.count({where}),
        ])

        return {
            data: files,
            total,
            skip,
        }
    },

    async deleteDocument(
        id: number,
    ) {
        const data = await db.document.findUnique({
            where: {
                id,
            },
            select: {
                url: true,
            },
        })
        if (!data?.url) throw emptyDocumentException

        const documentPath = formatPath(data.url)

        await Promise.all([
            db.document.delete({
                where: {
                    id,
                },
            }),
            deletePath(documentPath),
            QdrantService.deleteChunks(id),
        ])
    },

    async updateName(
        id: number,
        name: string,
    ) {
        await db.document.update({
            where: {
                id,
            },
            data: {
                name,
            },
        })
    },

    async getDocumentInfoForDownload(
        id: number,
    ) {
        const document = await db.document.findUnique({
            where: {
                id,
            },
            select: {
                name: true,
                type: true,
                url: true,
                size: true,
            },
        })
        if (!document) throw emptyDocumentException

        return {
            fileName: `${document.name}.${document.type.toLowerCase()}`,
            filePath: formatPath(document.url),
            fileSize: document.size,
        }
    }
}