import 'dotenv/config';
import { Client } from 'pg';
import {db} from "@/config/db.js";
import {DocumentStatus} from "@/generated/prisma/enums.js";

import { takeNextPending } from './takeNextPending.js';
import { processingDocument } from './processingDocument.js';

const main = async () => {
    const listener = new Client({connectionString: process.env.DATABASE_URL})

    await db.document.updateMany({
        where: {
            status: DocumentStatus.PROCESSING,
        },
        data: {
            status: DocumentStatus.PENDING,
            stage: null,
            error: null,
        },
    })

    await listener.connect()
    await listener.query('LISTEN documents_pending')

    let isWorking = false

    const work = async () => {
        if (isWorking) return

        isWorking = true

        try {
            while (true) {
                const document = await takeNextPending()
                if (!document) break

                await processingDocument(document.id)
            }
        } finally {
            isWorking = false
        }
    }

    listener.on('notification', () => {
        work().catch(err => console.error('Document worker error:', err))
    })

    await work()
}

main().catch(err => {
    console.error('Document worker fatal:', err)
    process.exit(1)
})