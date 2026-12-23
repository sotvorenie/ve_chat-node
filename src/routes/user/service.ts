import bcrypt from "bcryptjs";
import {db} from "@/config/db.js";

import {
    duplicationLoginException,
    duplicationPasswordException,
    emptyUserDataException, invalidOldPasswordException,
    userException
} from "@utils/httpExceptions.js";
import {createJWTToken} from "@utils/createJWTToken.js";

export const UserService = {
    async updateName(
      userId: number,
      name: string,
    ) {
        const formattedName = name.trim()
        if (!formattedName.length) throw emptyUserDataException

        await db.user.update({
            where: {
                id: userId,
            },
            data: {
              name: formattedName,
            },
        })
    },

    async updatePassword(
      userId: number,
      password: string,
      oldPassword: string,
    ) {
        const user = await db.user.findUnique({
            where: {
                id: userId,
            },
            select: {
              password: true,
            },
        })
        if (!user) throw userException

        const isOldValid = await bcrypt.compare(oldPassword, user.password)
        if (!isOldValid) throw invalidOldPasswordException

        const formattedPassword = password.trim()

        const isSame = await bcrypt.compare(formattedPassword, user.password)
        if (isSame) throw duplicationPasswordException

        const newPassword = await bcrypt.hash(formattedPassword, 10)

        const newUserData = await db.user.update({
            where: {
                id: userId,
            },
            data: {
                password: newPassword,
                tokenVersion: {increment: 1},
            },
            select: {
                tokenVersion: true,
            },
        })

        return createJWTToken(userId, newUserData.tokenVersion)
    },

    async updateLogin(
      userId: number,
      login: string,
    ) {
        const formattedLogin = login.trim()
        if (!formattedLogin) throw emptyUserDataException

        const userWithLogin = await db.user.findUnique({
            where: {
                login: formattedLogin,
            },
            select: {
                id: true,
            },
        })
        if (userWithLogin) throw duplicationLoginException

        const newUserData = await db.user.update({
            where: {
                id: userId,
            },
            data: {
                login: formattedLogin,
                tokenVersion: {increment: 1},
            },
            select: {
                tokenVersion: true,
            },
        })

        return createJWTToken(userId, newUserData.tokenVersion)
    },
}