import { Router, type Request, type Response } from 'express';

import {UserService} from "@routes/user/service.js";
import {oldPasswordSchema} from "@routes/user/schemas.js";

import {asyncHandler} from "@middleware/asyncHandler.js";
import {getUser} from "@middleware/auth.js";

import {nameSchema} from "@schemas/nameSchema.js";
import {passwordSchema} from "@schemas/passwordSchema.js";
import {loginSchema} from "@schemas/loginSchema.js";

import {successResponse} from "@responses/successResponse.js";

export const userRouter = Router();

userRouter.patch('/name', getUser(), asyncHandler(async (req: Request, res: Response) => {
    const {name} = nameSchema.parse(req.body)
    const userId = req.user!.id

    await UserService.updateName(userId, name)

    successResponse(res)
}))

userRouter.patch('/password', getUser(), asyncHandler(async (req: Request, res: Response) => {
    const {password, old_password: oldPassword} = passwordSchema.extend(oldPasswordSchema.shape).parse(req.body)
    const userId = req.user!.id

    const newToken = await UserService.updatePassword(userId, password, oldPassword)

    res.json({
        token: newToken,
    })
}))

userRouter.patch('/login', getUser(), asyncHandler(async (req: Request, res: Response) => {
    const {login} = loginSchema.parse(req.body)
    const userId = req.user!.id

    const newToken = UserService.updateLogin(userId, login)

    res.json({
        token: newToken,
    })
}))