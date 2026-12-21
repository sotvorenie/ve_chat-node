import path from "node:path";

import {BASE_STORAGE_DIR} from "@/config/config.js";

export const createUrl = (
    filePath: string | null,
): string => {
    if (!filePath) return ''
    const clearPath = filePath.replaceAll('"', '')
    const relativePath = path.relative(BASE_STORAGE_DIR, clearPath)
    const normalizedPath = relativePath.split(path.sep).join('/')
    return `/static/${normalizedPath}`
}