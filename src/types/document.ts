import {DocumentStatus} from "@/generated/prisma/enums.js";

export type DocumentEvent = {
    id: number
    status: DocumentStatus
    stage: string | null
    error: string | null
}