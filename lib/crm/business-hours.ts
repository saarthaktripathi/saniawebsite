/**
 * Business-hours arithmetic for first-response SLA targets (DEV-050 / V3-074).
 * Hours and holidays come from the `crm.businessHours` system setting; the defaults below are a
 * placeholder pending operations confirmation (docs/content-gaps.md).
 */
export interface BusinessHours {
  timeZoneOffsetMinutes: number;
  /** 0 = Sunday … 6 = Saturday */
  days: number[];
  start: string; // "HH:MM"
  end: string; // "HH:MM"
  /** ISO dates (YYYY-MM-DD) in local time. */
  holidays: string[];
}

export const DEFAULT_BUSINESS_HOURS: BusinessHours = {
  timeZoneOffsetMinutes: 330,
  days: [1, 2, 3, 4, 5],
  start: "09:30",
  end: "18:00",
  holidays: [],
};

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Adds `hours` of business time to `from`, skipping nights, non-working days and holidays. */
export function addBusinessHours(from: Date, hours: number, cfg: BusinessHours = DEFAULT_BUSINESS_HOURS): Date {
  const offset = cfg.timeZoneOffsetMinutes * 60_000;
  const startMin = toMinutes(cfg.start);
  const endMin = toMinutes(cfg.end);
  let remaining = Math.round(hours * 60);
  // Work in "local wall-clock" milliseconds.
  let local = from.getTime() + offset;
  for (let guard = 0; guard < 3650 && remaining > 0; guard++) {
    const d = new Date(local);
    const dayStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const iso = new Date(dayStart).toISOString().slice(0, 10);
    const minuteOfDay = Math.floor((local - dayStart) / 60_000);
    const working = cfg.days.includes(d.getUTCDay()) && !cfg.holidays.includes(iso);
    if (!working || minuteOfDay >= endMin) {
      local = dayStart + 86_400_000 + startMin * 60_000;
      continue;
    }
    const begin = Math.max(minuteOfDay, startMin);
    const available = endMin - begin;
    const used = Math.min(available, remaining);
    remaining -= used;
    local = dayStart + (begin + used) * 60_000;
    if (remaining > 0) local = dayStart + 86_400_000 + startMin * 60_000;
  }
  return new Date(local - offset);
}
