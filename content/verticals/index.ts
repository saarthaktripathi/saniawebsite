import type { VerticalContent, VerticalKey } from "@/content/types";
import { content as talentSolutions } from "./talent-solutions";
import { content as oneDayHiring } from "./one-day-hiring";
import { content as payrollSolutions } from "./payroll-solutions";
import { content as globalPlacements } from "./global-placements";
import { content as educationalServices } from "./educational-services";
import { content as skillAcademy } from "./skill-academy";
import { content as jobMitra } from "./job-mitra";

export const verticalContent: Record<VerticalKey, VerticalContent> = {
  "talent-solutions": talentSolutions,
  "one-day-hiring": oneDayHiring,
  "payroll-solutions": payrollSolutions,
  "global-placements": globalPlacements,
  "educational-services": educationalServices,
  "skill-academy": skillAcademy,
  "job-mitra": jobMitra,
};

export function isVerticalKey(v: string): v is VerticalKey {
  return Object.hasOwn(verticalContent, v);
}
