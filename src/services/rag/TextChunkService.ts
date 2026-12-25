import type {TextChunk} from "@/types/chunk.js";

export const getTextChunks = (
    text: string,
): TextChunk[] => {
    if (!text.length) return []

    const chunks: TextChunk[] = []

    for (let i = 0; i < Math.ceil(text.length / 1000); i++) {
        const startPosition = i * 1000
        const chunkText = text.slice(startPosition, startPosition + 1200)
        chunks.push({
            index: i,
            text: chunkText,
        })
    }

    return chunks
}