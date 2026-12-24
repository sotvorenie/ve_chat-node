import {QdrantClient} from "@qdrant/js-client-rest";

export const qdrant = new QdrantClient({
    url: "http://localhost:6333",
})

export const QDRANT_CONFIG = {
    collections: {
        documents: {
            name: "vechat_documents",
            vectors: {
                size: 768,
                distance: "Cosine" as const,
            },
        },
    },
}

export const initQdrant = async () => {
    const {name, vectors} = QDRANT_CONFIG.collections.documents

    try {
        const collections = await qdrant.getCollections()

        const exists = collections.collections.some(
            collection => collection.name === name,
        )

        if (exists) {
            console.log(`[Qdrant] Collection "${name}" already exists`)
            return
        }

        await qdrant.createCollection(name, {vectors})

        console.log(`[Qdrant] Collection "${name}" created`)
    } catch (err) {
        console.error("[Qdrant] Initialization failed:", err)
        throw err
    }
}