import type {DocumentSelect} from "@/generated/prisma/models/Document.js";

export const documentSelect = {
    id: true,
    name: true,
    url: true,
    type: true,
    size: true,
} as DocumentSelect