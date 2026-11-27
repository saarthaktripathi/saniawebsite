/**
 * Idempotent reference-data seed. Safe to run in every environment: it creates or refreshes
 * roles, permissions, departments, enquiry categories and registry defaults, and NEVER creates
 * users, contacts, offices or published/verified records.
 *
 *   npm run db:seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import { PERMISSIONS, ROLES } from "../config/permissions";
import { DEPARTMENTS, type DepartmentKey } from "../config/departments";
import { FORMS } from "../config/forms";
import { PLATFORM_ORDER, platformsMeta } from "../config/platforms";
import { runtimeConnectionString } from "../lib/database/connection-string";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: runtimeConnectionString(process.env.DATABASE_URL!) }) });

/** Workbook "City & Office Registry": both cities remain NOT VERIFIED and unpublished. */
const CITY_REGISTRY = [
  {
    slug: "bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    latitude: 12.9716,
    longitude: 77.5946,
    notes: "Workbook: service and registered-office presence to verify. Office address and staffing to confirm. Do not display as verified.",
    ownerRole: "Operations",
  },
  {
    slug: "hyderabad",
    city: "Hyderabad",
    state: "Telangana",
    latitude: 17.385,
    longitude: 78.4867,
    notes: "Workbook: relevant service operations to confirm. No office asserted. Do not generate a location pin without evidence.",
    ownerRole: "Operations",
  },
];

async function main() {
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    await db.permission.upsert({ where: { key }, create: { key, description }, update: { description } });
  }
  for (const [key, r] of Object.entries(ROLES)) {
    await db.role.upsert({ where: { key }, create: { key, name: r.name, description: r.description }, update: { name: r.name, description: r.description } });
  }
  for (const key of Object.keys(DEPARTMENTS) as DepartmentKey[]) {
    const d = DEPARTMENTS[key];
    await db.department.upsert({ where: { key }, create: { key, name: d.name, restricted: d.restricted }, update: { name: d.name, restricted: d.restricted } });
  }
  for (const f of FORMS) {
    const kind = f.kind === "partner" ? "PARTNER" : f.kind === "service" ? "SERVICE" : "GENERAL";
    await db.enquiryCategory.upsert({
      where: { key: f.key },
      create: { key: f.key, formId: f.id, name: f.title, kind, departmentKey: f.department },
      update: { formId: f.id, name: f.title, kind, departmentKey: f.department },
    });
  }
  for (const k of PLATFORM_ORDER) {
    const p = platformsMeta[k];
    // Status is only set on first creation; later changes belong to the admin registry.
    await db.platformRegistry.upsert({
      where: { key: k },
      create: { key: k, name: p.name, audience: p.audience, description: p.description, status: p.defaultStatus },
      update: { name: p.name, audience: p.audience, description: p.description },
    });
  }
  for (const c of CITY_REGISTRY) {
    await db.serviceLocation.upsert({ where: { slug: c.slug }, create: { ...c, coverageType: "NO_CLAIM", verification: "NOT_VERIFIED", published: false }, update: {} });
  }
  console.log(`Seeded ${Object.keys(PERMISSIONS).length} permissions, ${Object.keys(ROLES).length} roles, ${Object.keys(DEPARTMENTS).length} departments, ${FORMS.length} form categories, ${PLATFORM_ORDER.length} platforms, ${CITY_REGISTRY.length} unverified cities.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
