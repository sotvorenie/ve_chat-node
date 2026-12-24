import {z} from "zod";

import {embeddingApiException, embeddingResponseException} from "@utils/httpExceptions.js";
import type {TextChunk} from "@/types/chunk.js";

const embeddingResponseSchema = z.object({
    object: z.string(),
    data: z.array(
        z.object({
            object: z.string(),
            embedding: z.array(z.number()).length(768),
            index: z.number(),
        }),
    ).min(1),
    model: z.string(),
    usage: z.object({
        prompt_tokens: z.number(),
        total_tokens: z.number(),
    }),
})

export const EmbeddingsService = {
    async getEmbedding(
        text: string,
    ) {
        let response
        try {
            response = await fetch('http://localhost:1235/v1/embeddings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'text-embedding-nomic-embed-text-v1.5',
                    input: text,
                }),
            })
        } catch {
            throw embeddingApiException
        }

        if (!response.ok) throw embeddingApiException

        const rawData: unknown = await response.json()
        const result = embeddingResponseSchema.safeParse(rawData)

        if (!result.success) throw embeddingResponseException

        const embedding = result.data.data[0]?.embedding
        if (!embedding) throw embeddingResponseException

        return embedding
    },

    async getEmbeddings(
      chunks: TextChunk[],
      onProgress?: (progress: {
          completed: number,
          total: number,
          percent: number,
      }) => void,
    ) {
        const embeddings: number[][] = []

        for (let i = 0; i < chunks.length; i++) {
            const embedding = await this.getEmbedding(chunks[i]!.text)

            embeddings.push(embedding)

            onProgress?.({
                completed: i + 1,
                total: chunks.length,
                percent: Math.round(((i + 1) / chunks.length) * 100),
            })
        }

        return embeddings
    },
}