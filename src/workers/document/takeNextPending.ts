import { db } from "@/config/db.js";
import type { Document } from "@/generated/prisma/client.js";

export const takeNextPending = async () => {
    const rows = await db.$queryRaw<Document[]>`
        UPDATE documents
        SET status = 'PROCESSING',
            updated_at = NOW()
        WHERE id = (
            SELECT id
            FROM documents
            WHERE status = 'PENDING'
            ORDER BY created_at
            LIMIT 1
            FOR UPDATE SKIP LOCKED
        )
        RETURNING *
    `;

    return rows[0] ?? null;
};