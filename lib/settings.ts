import "server-only";
import { z } from "zod";
import type { Prisma } from "@/lib/generated/prisma/client";
import { DEFAULT_BUSINESS_HOURS, type BusinessHours } from "@/lib/crm/business-hours";

/** Typed system settings (admin "System configuration" module). */
export const SETTINGS = {
  "crm.businessHours": z.object({
    timeZoneOffsetMinutes: z.number().int().min(-720).max(840),
    days: z.array(z.number().int().min(0).max(6)).min(1),
    start: z.string().regex(/^\d{2}:\d{2}$/),
    end: z.string().regex(/^\d{2}:\d{2}$/),
    holidays: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  }),
  "privacy.requestResponseDays": z.number().int().min(1).max(90),
  "retention.closedEnquiryDays": z.number().int().min(30).max(3650),
} as const;

export type SettingKey = keyof typeof SETTINGS;

export const SETTING_DEFAULTS: { [K in SettingKey]: z.infer<(typeof SETTINGS)[K]> } = {
  "crm.businessHours": DEFAULT_BUSINESS_HOURS,
  // Placeholder pending legal advice on applicable timelines (docs/content-gaps.md).
  "privacy.requestResponseDays": 30,
  "retention.closedEnquiryDays": 730,
};

type Reader = Pick<Prisma.TransactionClient, "systemSetting">;

export async function getSetting<K extends SettingKey>(client: Reader, key: K): Promise<z.infer<(typeof SETTINGS)[K]>> {
  const row = await client.systemSetting.findUnique({ where: { key } });
  if (!row) return SETTING_DEFAULTS[key];
  const parsed = SETTINGS[key].safeParse(row.value);
  return (parsed.success ? parsed.data : SETTING_DEFAULTS[key]) as z.infer<(typeof SETTINGS)[K]>;
}

export async function getBusinessHours(client: Reader): Promise<BusinessHours> {
  return getSetting(client, "crm.businessHours");
}
