import type {MessageSelect} from "@/generated/prisma/models/Message.js";

export const messageSelect = {
    id: true,
    role: true,
    content: true,
} as MessageSelect