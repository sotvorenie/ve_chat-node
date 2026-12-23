import z from "zod";

export const oldPasswordSchema = z.object({
    old_password: z.string(),
})