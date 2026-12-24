import {z} from "zod";

import {embeddingApiException, embeddingResponseException} from "@utils/httpExceptions.js";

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

export const getEmbedding = async (
    text: string,
): Promise<number[]> => {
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
}