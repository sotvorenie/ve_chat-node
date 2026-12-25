import {PDFParse} from "pdf-parse";
import mammoth from "mammoth";
import fs from "node:fs/promises";
import path from "node:path";

import {fileFormatException} from "@utils/httpExceptions.js";

export const parseDocument = async (
    filePath: string,
): Promise<string> => {
    const allTypes: Record<'pdf' | 'docx' | 'txt', () => Promise<string>> = {
        pdf: async () => {
            const parser = new PDFParse({url: filePath})

            try {
                const result = await parser.getText()
                return result.text
            } finally {
                await parser.destroy()
            }
        },
        docx: async () => {
            const result = await mammoth.extractRawText({path: filePath})
            return result.value
        },
        txt: async () => {
            return fs.readFile(filePath, 'utf-8')
        }
    }

    const ext = path.extname(filePath).slice(1).toLowerCase()
    if (!(ext in allTypes)) throw fileFormatException

    return allTypes[ext as keyof typeof allTypes]()
}