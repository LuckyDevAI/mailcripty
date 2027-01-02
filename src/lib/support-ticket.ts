import "@/lib/zod-config";
import { z } from 'zod'
import { LANGUAGE_CODES } from '@/lib/languages'
export const SUPPORT_TOPICS = ['informazioni', 'piani', 'enterprise', 'tecnico', 'privacy', 'migrazione'] as const
export const supportTicketSchema = z.object({
  name: z.string().trim().min(2).max(100), email: z.email().max(255), subject: z.string().trim().min(3).max(150),
  topic: z.enum(SUPPORT_TOPICS), message: z.string().trim().min(10).max(2000),
  lang: z.string().refine(v => LANGUAGE_CODES.includes(v as typeof LANGUAGE_CODES[number])),
  token: z.string().max(4096).optional(), company_website: z.string().max(200).optional(),
})
