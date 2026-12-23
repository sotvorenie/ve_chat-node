import {type NextFunction, type Request, type Response} from 'express';
import jwt from 'jsonwebtoken';
import {db} from "@/config/db.js";

import {jwtException} from "@utils/httpExceptions.js";

import {userSelect} from "@selects/userSelect.js";

const SECRET_KEY: string = process.env.SECRET_KEY as string

interface Payload {
    sub?: string
    tokenVersion?: number
}

export const getUser = (
    required: boolean = true,
) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const deny = () => res.status(jwtException.status).json({ detail: jwtException.detail })
        const pass = () => next()

        try {
            const authHeader = req.headers.authorization
            if (!authHeader?.startsWith('Bearer ')) {
                return required ? deny() : pass()
            }

            const token = authHeader.slice('Bearer '.length)
            let payload: Payload
            try {
                payload = jwt.verify(token, SECRET_KEY) as Payload
            } catch {
                return required ? deny() : pass()
            }

            const user = await db.user.findUnique({
                where: {
                    id: Number(payload.sub),
                },
                select: userSelect,
            })
            if (!user) {
                return required ? deny() : pass()
            }
            if ((payload.tokenVersion ?? 0) !== user.tokenVersion) {
                return required ? deny() : pass()
            }
            req.user = user

            pass()
        } catch (err) {
            return next(err)
        }
    }
}

export const getAdmin = () => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const deny = () => res.status(jwtException.status).json({ detail: jwtException.detail })
        const pass = () => next()

        try {
            const authHeader = req.headers.authorization
            if (!authHeader?.startsWith('Bearer ')) return deny()

            const token = authHeader.slice('Bearer '.length)
            let payload: Payload
            try {
                payload = jwt.verify(token, SECRET_KEY) as Payload
            } catch {
                return deny()
            }

            const user = await db.user.findUnique({
                where: {
                    id: Number(payload.sub),
                },
                select: userSelect,
            })
            if (!user || user.role !== 'ADMIN') return deny()
            if ((payload.tokenVersion ?? 0) !== user.tokenVersion) return deny()
            req.user = user

            pass()
        } catch (err) {
            return next(err)
        }
    }
}