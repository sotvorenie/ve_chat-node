import { type Request, type Response, type NextFunction } from 'express';
import 'dotenv/config'
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

import {initQdrant} from "@/config/qdrant.js";

import {testRouter} from "@routes/test.js";
import {authRouter} from "@routes/auth/index.js";
import {documentsRouter} from "@routes/documents/index.js";
import {uploadRouter} from "@routes/upload/index.js";
import {chatsRouter} from "@routes/chats/index.js";

import {abortedException} from "@utils/httpExceptions.js";

import {DocumentEventsService} from "@services/DocumentEventService.js";

const app = express();
const PORT = process.env.PORT;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use((req: Request, res: Response, next: NextFunction) => {
    const controller = new AbortController()
    req.abortController = controller

    req.checkAborted = () => {
        if (req.abortController?.signal.aborted) throw abortedException
    }

    res.on('close', () => {
        if (!res.writableEnded) controller.abort()
    })

    next()
})

app.use('/api', testRouter)
app.use('/api/auth', authRouter)
app.use('/api/documents', documentsRouter)
app.use('/api/upload', uploadRouter)
app.use('/api/chats', chatsRouter)

await initQdrant()
DocumentEventsService.start()

app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Сервер запущен на порту ${PORT}`)
})