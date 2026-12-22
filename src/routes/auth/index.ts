import { Router, type Request, type Response } from 'express';

import {AuthService} from "@routes/auth/service.js";
import {authBaseSchema} from "@routes/auth/schemas.js";
import {authResponse} from "@routes/auth/responses.js";

import {asyncHandler} from "@middleware/asyncHandler.js";
import {getUser} from "@middleware/auth.js";

import {nameSchema} from "@schemas/nameSchema.js";

import {successResponse} from "@responses/successResponse.js";

export const authRouter = Router();

authRouter.post('/register', asyncHandler(async (req: Request, res: Response) => {
    const { login, password, name } = authBaseSchema.extend(nameSchema.shape).parse(req.body)

    const newUser = await AuthService.register(login, password, name)

    return authResponse(res, newUser)
}))

authRouter.post('/login', asyncHandler(async (req: Request, res: Response) => {
    const {login, password} = authBaseSchema.parse(req.body)

    const user = await AuthService.logIn(login, password)

    return authResponse(res, user)
}))

authRouter.get('/me', getUser(), asyncHandler(async (req: Request, res: Response) => {
    return authResponse(res, req.user!)
}))

authRouter.post('/logout-all', getUser(), asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id

    await AuthService.logOutAll(userId)

    successResponse(res)
}))
