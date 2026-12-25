import pg from "pg";
import { db } from "@/config/db.js";

import type {DocumentEvent} from "@/types/document.js";

const { Client } = pg

type Subscriber = (document: DocumentEvent) => void

const subscribers = new Map<number, Set<Subscriber>>()

let client: pg.Client | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null

let isStarted = false
let isConnecting = false

const RECONNECT_DELAY = 3000

const notifySubscribers = async (documentId: number) => {
    const documentSubscribers = subscribers.get(documentId)
    if (!documentSubscribers?.size) return

    const document = await db.document.findUnique({
        where: {
            id: documentId,
        },
        select: {
            id: true,
            status: true,
            stage: true,
            error: true,
        },
    })
    if (!document) return

    for (const callback of documentSubscribers) {
        try {
            callback(document)
        } catch (error) {
            console.error("[DocumentEventsService] Subscriber error:", error)
        }
    }
}

const syncSubscribers = async () => {
    const documentIds = [...subscribers.keys()]

    for (const documentId of documentIds) {
        await notifySubscribers(documentId)
    }
}

const scheduleReconnect = () => {
    if (!isStarted || reconnectTimer) return

    reconnectTimer = setTimeout(() => {
        reconnectTimer = null
        void connect()
    }, RECONNECT_DELAY)
}

const handleDisconnect = (connection: pg.Client) => {
    if (client !== connection) return
    client = null
    scheduleReconnect()
}

const connect = async () => {
    if (!isStarted || isConnecting || client) return

    isConnecting = true

    const connection = new Client({connectionString: process.env.DATABASE_URL})
    client = connection

    connection.on("notification", (message) => {
        if (!message.payload) return

        const documentId = Number(message.payload)
        if (!Number.isInteger(documentId)) return

        void notifySubscribers(documentId).catch((error) => {
            console.error("[DocumentEventsService] Notification handling error:", error,)
        })
    })

    connection.on("error", () => {handleDisconnect(connection)})
    connection.on("end", () => {handleDisconnect(connection)})

    try {
        await connection.connect()
        await connection.query("LISTEN documents_progress")
        await syncSubscribers()
    } catch (error) {
        handleDisconnect(connection)

        try {
            await connection.end();
        } catch {}
    } finally {
        isConnecting = false
    }
}

export const DocumentEventsService = {
    start() {
        if (isStarted) return
        isStarted = true
        void connect()
    },

    subscribe(documentId: number, callback: Subscriber) {
        let documentSubscribers = subscribers.get(documentId)

        if (!documentSubscribers) {
            documentSubscribers = new Set()
            subscribers.set(documentId, documentSubscribers)
        }

        documentSubscribers.add(callback)
        void notifySubscribers(documentId)

        return () => {
            documentSubscribers?.delete(callback)

            if (documentSubscribers?.size === 0) {
                subscribers.delete(documentId)
            }
        }
    },
}