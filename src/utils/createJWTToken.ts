import jwt from "jsonwebtoken";

const SECRET_KEY: string = process.env.SECRET_KEY as string

export const createJWTToken = (
    userId: number,
    tokenVersion: number,
) => {
    const expiresIn = 60 * 60 * 24 * 7
    const payload = {
        sub: String(userId),
        tokenVersion,
    }
    return jwt.sign(payload, SECRET_KEY, {expiresIn})
}