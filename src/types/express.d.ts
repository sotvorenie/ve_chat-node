import type {UserRole} from "@/generated/prisma/enums.js";

export interface User {
    id: number
    name: string
    login: string
    role: UserRole
    tokenVersion: number
}

declare global {
    namespace Express {
        interface Request {
            user?: User
            abortController: AbortController
            checkAborted: () => void
        }
    }
}