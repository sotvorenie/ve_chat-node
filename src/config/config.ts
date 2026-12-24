import path from "node:path";

export const BASE_STORAGE_DIR = path.resolve(process.env.BASE_STORAGE_DIR as string)
export const TEMPORARY_DIRECTORY = path.join(BASE_STORAGE_DIR, 'temporary')

export const FILES_DIRECTORY = path.join(BASE_STORAGE_DIR, 'files')

export const ALLOWED_FILE_SUFFIX = new Set(['.pdf', '.docx', '.txt'])