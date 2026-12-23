import {db} from "@/config/db.js";

import {getSkip} from "@utils/getSkip.js";
import {formatPath} from "@utils/formatPath.js";
import {emptyDocumentException} from "@utils/httpExceptions.js";
import {deletePath} from "@utils/deletePath.js";

export const DocumentsService = {
    async getDocuments(
        page: number = 1,
        limit: number = 21,
    ) {
        const skip = getSkip(page, limit)

        const [files, total] = await Promise.all([
            db.document.findMany({
                skip,
                take: limit,
                orderBy: {
                    createdAt: 'desc',
                },
            }),
            db.document.count(),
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
        ])
    },
}