import { z } from 'zod';
import {DocumentType} from "@/generated/prisma/enums.js";

import type {SortBy} from "@/types/filters.js";

export const filtersSchema = z.object({
    search: z.string().optional(),
    type: z.enum(DocumentType).optional(),
    sort_by: z.custom<SortBy>().optional(),
})

export type Filters = z.infer<typeof filtersSchema>;