import { z } from 'zod';

export const messageSchema = z.object({
    message: z.string().min(1).max(10000),
})

export const searchSchema = z.object({
    search: z.string().optional(),
})