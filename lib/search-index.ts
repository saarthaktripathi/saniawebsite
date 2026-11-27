import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import { PARTNERSHIP_ORDER, partnershipsMeta } from "@/config/partnerships";
import { PLATFORM_ORDER, platformsMeta } from "@/config/platforms";
import { FORMS } from "@/config/forms";
import { verticalContent } from "@/content/verticals";
import { partnerships } from "@/content/partnerships";
import { platforms } from "@/content/platforms";
import * as corporate from "@/content/corporate";
import * as legal from "@/content/legal";

export interface SearchEntry {
  title: string;
  href: string;
  type: "Service" | "Guide" | "FAQ" | "Partnership" | "Platform" | "Company" | "Form" | "Legal";
  text: string;
}

/** Index of approved public content only (services, guides, FAQs, partnerships, pages, forms). */
export function buildSearchIndex(): SearchEntry[] {
  const out: SearchEntry[] = [];
  for (const k of VERTICAL_ORDER) {
    const c = verticalContent[k];
    out.push({ title: verticals[k].name, href: `/verticals/${k}`, type: "Service", text: `${c.hero.lead} ${verticals[k].coreOffer} ${c.sectors.items.join(" ")}` });
    for (const t of c.topics) out.push({ title: `${t.title} — ${verticals[k].shortName}`, href: `/verticals/${k}/${t.slug}`, type: "Guide", text: t.summary });
    const faqs = [...c.faqs, ...c.topics.flatMap((t) => t.faqGroups?.flatMap((g) => g.faqs) ?? [])];
    for (const f of faqs) out.push({ title: f.q, href: `/verticals/${k}/faq`, type: "FAQ", text: f.a.slice(0, 220) });
  }
  for (const k of PARTNERSHIP_ORDER) {
    out.push({ title: partnershipsMeta[k].name, href: `/partnerships/${k}`, type: "Partnership", text: `${partnerships[k].hero.lead} ${partnershipsMeta[k].summary}` });
  }
  for (const k of PLATFORM_ORDER) {
    out.push({ title: platformsMeta[k].name, href: platformsMeta[k].route, type: "Platform", text: platforms[k].hero.lead });
  }
  const pages: [keyof typeof corporate, string][] = [
    ["about", "/about"],
    ["leadership", "/leadership"],
    ["companyProfile", "/company-profile"],
    ["corporateInformation", "/corporate-information"],
    ["careers", "/careers"],
    ["business", "/business"],
    ["businessIndia", "/business/india"],
    ["businessInternational", "/business/international"],
    ["contact", "/contact"],
    ["support", "/support"],
    ["locationsIntro", "/locations"],
  ];
  for (const [key, href] of pages) {
    const p = corporate[key];
    out.push({ title: p.title, href, type: "Company", text: p.lead });
  }
  const legalPages: [keyof typeof legal, string][] = [
    ["privacyPolicy", "/privacy-policy"],
    ["privacyRequests", "/privacy/requests"],
    ["privacyChoices", "/privacy/choices"],
    ["grievance", "/grievance"],
    ["termsOfUse", "/terms-of-use"],
    ["security", "/security"],
  ];
  for (const [key, href] of legalPages) {
    const p = legal[key] as { title: string; lead: string };
    out.push({ title: p.title, href, type: "Legal", text: p.lead });
  }
  for (const f of FORMS) out.push({ title: f.title, href: f.path, type: "Form", text: f.intro });
  return out;
}
