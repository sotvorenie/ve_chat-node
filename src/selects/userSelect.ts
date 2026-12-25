import type {UserSelect} from "@/generated/prisma/models/User.js";

export const userSelect = {
    id: true,
    name: true,
    login: true,
    role: true,
    tokenVersion: true,
} as UserSelect