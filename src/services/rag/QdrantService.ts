import {randomUUID} from "node:crypto";

import type {TextChunk} from "@/types/chunk.js";
import {qdrant, QDRANT_CONFIG} from "@/config/qdrant.js";

import {chunksEmbeddingsMismatchException} from "@utils/httpExceptions.js";

export const QdrantService = {
    async saveChunks(
      documentId: number,
      chunks: TextChunk[],
      embeddings: number[][],
    ) {
        if (chunks.length !== embeddings.length) throw chunksEmbeddingsMismatchException

        const points = chunks.map((chunk, index) => ({
            id: randomUUID(),
            vector: embeddings[index]!,
            payload: {
              text: chunk.text,
              documentId,
              chunkIndex: chunk.index,
            },
        }))

        await qdrant.upsert(
            QDRANT_CONFIG.collections.documents.name,
            {
                points,
            },
        )
    },

    async searchChunks(
        embedding: number[],
        limit: number = 5,
    ) {
        return qdrant.query(
            QDRANT_CONFIG.collections.documents.name,
            {
                query: embedding,
                limit,
                with_payload: true,
                with_vector: false,
            },
        )
    },

    async deleteChunks(
      documentId: number,
    ) {
        await qdrant.delete(
            QDRANT_CONFIG.collections.documents.name,
            {
                filter: {
                    must: [
                        {
                            key: 'documentId',
                            match: {
                                value: documentId,
                            },
                        },
                    ],
                },
            },
        )
    },
}