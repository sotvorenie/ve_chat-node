export interface EmbeddingItem {
    object: string
    embedding: number[]
    index: number
}

export interface EmbeddingResponse {
    object: string
    data: EmbeddingItem[]
    model: string
    usage: {
        prompt_tokens: number
        total_tokens: number
    }
}