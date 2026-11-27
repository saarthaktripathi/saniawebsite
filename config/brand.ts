/**
 * Sania brand tokens — sourced from "Sania Job Bowl - Brand Guidelines" (Copyright © 2025).
 * Page references are to that PDF. Do not add colours that are not in the brand book;
 * CSS custom properties in app/globals.css mirror these values and must stay in sync
 * (tests/unit/brand.test.ts enforces this).
 */

/** Brand Colors, p.22. Note: the book prints RGB "17, 78, 246" for Royal Blue, which does not
 * match its HEX. The HEX value is used because it matches the colour actually used throughout
 * the artwork (logo pages 10–14). Raised as an open brand question in docs/content-gaps.md. */
export const brandColors = {
  royalBlue: "#2E3A97",
  athensWhite: "#F0F0F2",
  blackRussian: "#030015",
} as const;

/** Tone scales, pp.24–31 (darkest → lightest as printed). */
export const toneScales = {
  sapphire: ["#0B0E23", "#171D4A", "#232C71", "#2E3A97", "#3A4AC0", "#5E6CCE", "#868FDA", "#ADB4E6", "#FBFBFE"],
  jewel: ["#072B16", "#0F572C", "#168242", "#1EAE59", "#25D96E", "#51E18B", "#A8F0C5", "#D3F7E2"],
  atlantis: ["#070802", "#2B320B", "#4F5C14", "#73861D", "#97B026", "#B7D437", "#C6DD5F", "#D5E689"],
  scampi: ["#0F101F", "#202241", "#313463", "#424685", "#5358A6", "#7478B9", "#9699CA", "#B8BADB"],
  flamingo: ["#210803", "#501407", "#7E210B", "#AD2D0F", "#DC3914", "#ED5735", "#F17E64", "#F5A593"],
  mountainMeadow: ["#062D25", "#0D594B", "#138670", "#19B194", "#20DFBB", "#4CE6C8", "#79ECD6", "#A6F2E4"],
  blackRussian: ["#030015", "#1C1A2C", "#353344", "#4F4D5B", "#686673", "#81808A", "#9A99A1", "#B3B3B9", "#CDCCD0"],
  athensWhite: ["#181818", "#303030", "#484849", "#606061", "#787879", "#909091", "#A8A8A9", "#C0C0C2", "#F0F0F2"],
} as const;

/**
 * Per-vertical accents. Sister-company colours, p.23 and p.15. `base` is the brand colour,
 * `deep` is the tone from the same scale that passes WCAG AA (4.5:1) as text on white,
 * `on` is the text colour that passes AA on `base`.
 *
 * Talent Solutions and Educational Services have no sister-company colour or logo in the brand
 * book; they use the parent Royal Blue until brand assets are approved (docs/content-gaps.md).
 */
export const verticalAccents = {
  "talent-solutions": { base: "#2E3A97", deep: "#2E3A97", on: "#FFFFFF", tint: "#ADB4E6", source: "parent" },
  "one-day-hiring": { base: "#B7D437", deep: "#4F5C14", on: "#030015", tint: "#D5E689", source: "Atlantis" },
  "payroll-solutions": { base: "#0F572C", deep: "#0F572C", on: "#FFFFFF", tint: "#D3F7E2", source: "Jewel" },
  "global-placements": { base: "#19B194", deep: "#0D594B", on: "#030015", tint: "#A6F2E4", source: "Mountain Meadow" },
  "educational-services": { base: "#2E3A97", deep: "#2E3A97", on: "#FFFFFF", tint: "#ADB4E6", source: "parent" },
  "skill-academy": { base: "#ED5735", deep: "#AD2D0F", on: "#030015", tint: "#F5A593", source: "Flamingo" },
  "job-mitra": { base: "#5358A6", deep: "#424685", on: "#FFFFFF", tint: "#B8BADB", source: "Scampi" },
} as const;

/** Typography, pp.35–38. Urbanist (Regular, Medium, Semi Bold, Bold, Extra Bold). */
export const typography = {
  family: "Urbanist",
  weights: [400, 500, 600, 700, 800],
  h1: { weight: 800, sizePx: 48, lineHeight: 1, letterSpacingEm: -0.03 },
  body: { weight: 500, sizePx: 24, lineHeight: 1.4, letterSpacingEm: -0.02 },
  button: { weight: 700, sizePx: 24, lineHeight: "normal", letterSpacingEm: -0.02 },
} as const;

/** Layout grid, pp.42–45. */
export const grid = {
  desktop: { columns: 12, marginPx: 96, gutterPx: 24, maxContentPx: 1140 },
  tablet: { columns: 8, marginPx: 32, gutterPx: 20, maxContentPx: 720 },
  mobile: { columns: 4, marginPx: 16, gutterPx: 16, maxContentPx: null },
} as const;

/** Spacing scale, p.41 (4px modular system, 2–160px). */
export const spacingScalePx = [2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 56, 64, 80, 96, 112, 128, 144, 160] as const;

/**
 * Logo assets. Vector artwork extracted from the brand book PDF (pp.10–15) without alteration.
 * Clear space: 14px (vertical lockup), 28px (horizontal lockup) at reference size, pp.12–13.
 * The half-circle mark is approved for icon and favicon use only (p.14).
 */
export const logos = {
  horizontal: { src: "/brand/sania-logo-horizontal.svg", width: 862.76, height: 197.22 },
  horizontalWhite: { src: "/brand/sania-logo-horizontal-white.svg", width: 862.76, height: 197.22 },
  vertical: { src: "/brand/sania-logo-vertical.svg", width: 407.9, height: 164.9 },
  mark: { src: "/brand/sania-mark.svg", width: 216, height: 108 },
  verticals: {
    "one-day-hiring": "/brand/verticals/sania-one-day-hiring-white.svg",
    "payroll-solutions": "/brand/verticals/sania-payroll-solutions-white.svg",
    "global-placements": "/brand/verticals/sania-global-placements-white.svg",
    "skill-academy": "/brand/verticals/sania-skill-academy-white.svg",
    "job-mitra": "/brand/verticals/sania-job-mitra-white.svg",
  },
} as const;

/** Approved brand messaging (brand book pp.1, 2, 6, 7, 37, 38, 53; workbook Deployment Guide). */
export const messaging = {
  ecosystem: "One Company. Seven Specialized Verticals. One Connected Ecosystem.",
  positioning: "Empowering Jobs. Enabling Growth.",
  pillars: "Hiring | Skilling | Payroll | Placement — All in One Ecosystem.",
  tagline: "A smile in Every Job.",
  overview:
    "Sania Job Bowl is a hiring platform that connects people and companies through easy solutions for jobs, skilling, payroll, and placement.",
  summary: "Powering India’s workforce through hiring, skilling, and payroll solutions — all under one brand.",
  mission:
    "To simplify hiring and empower businesses with fast, transparent, and tech-driven recruitment solutions — across India and beyond.",
  vision:
    "To become India’s most trusted recruitment brand — enabling daily, monthly, and long-term hiring with a human touch and tech precision.",
  workThatWorks: "Work that works for everyone",
  workThatWorksLead: "Hiring, skilling, and payroll solutions — all connected to make jobs faster, easier, and better.",
  betterJobs: "Better Jobs With Real Impact",
  betterJobsLead: "At Sania, we connect people to work that fits their life — with support, speed, and real growth opportunities.",
} as const;
