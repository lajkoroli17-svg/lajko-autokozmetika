import { z } from "zod";
export const itemsParam = z.string().max(300).transform((s) => s.split(",").filter(Boolean).map((p) => {
  const [id, q] = p.split(":"); return { serviceId: Number(id), quantity: Number(q ?? 1) };
})).pipe(z.array(z.object({ serviceId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) })).min(1).max(20));
export const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const bookingBody = z.object({
  items: z.array(z.object({ serviceId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) })).min(1).max(20),
  date: dateStr,
  start: z.string().datetime(),
  locale: z.enum(["hu", "de", "en"]),
  customerName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().regex(/^[+0-9 ()\/-]{6,25}$/),
  carBrand: z.string().trim().min(1).max(60),
  carModel: z.string().trim().min(1).max(80),
  carYear: z.number().int().min(1950).max(2100).nullable().optional(),
  plate: z.string().trim().max(15).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  privacy: z.literal(true),
  website: z.string().max(0).optional(), // honeypot: robotok kitöltik
});
