import type { PlatformContent, PlatformKey, SimplePage } from "./types";

/**
 * Digital platform information pages (PG-094 … PG-097) and hub (PG-008).
 * Status comes from the platform registry; this copy describes INTENDED capabilities only.
 * No login, download or app-store references until a platform is released and its URL verified.
 */

const SUBJECT_TO_CHANGE =
  "The capabilities below describe what the platform is intended to offer. They are subject to change and are not available today.";

export const platforms: Record<PlatformKey, PlatformContent> = {
  "talent-network": {
    key: "talent-network",
    metaDescription:
      "Sania Talent Network is a candidate platform in development. Learn what it is intended to offer and how candidates can engage with Sania today.",
    hero: {
      eyebrow: "Digital Ecosystem · In Development",
      title: "Sania Talent Network",
      lead: "A candidate-facing platform in development, intended to make it easier to discover opportunities across Sania services.",
    },
    purpose: [
      "Sania Talent Network is being designed to give candidates a single place to explore opportunities connected to Sania Talent Solutions, Skill Academy and Job Mitra.",
      "The platform is in development and is not yet available. " + SUBJECT_TO_CHANGE,
    ],
    plannedCapabilities: [
      { title: "Opportunity discovery", body: "Intended to let candidates explore roles shared by Sania’s recruitment teams." },
      { title: "Candidate profile", body: "Intended to let candidates maintain a profile they control, with clear consent for how it is shared." },
      { title: "Skilling pathways", body: "Intended to surface relevant training programs offered through Skill Academy partners." },
      { title: "Application updates", body: "Intended to show the status of applications candidates have chosen to make." },
    ],
    eligibleAudience: [
      "Job seekers looking for roles through Sania Talent Solutions",
      "Learners connected with Skill Academy programs",
      "Job seekers supported by Job Mitra hubs, once hubs are authorized and active",
    ],
    privacyNote:
      "When the platform is released, candidate profiles will be shared with employers only with the candidate’s consent and in line with the Candidate Privacy Notice. No candidate data is collected for this platform today.",
    fallback: {
      title: "Looking for opportunities now?",
      body: "The Talent Network is not yet available. Learn how Sania Talent Solutions works with candidates, or contact the team.",
      label: "See the candidate experience",
      href: "/verticals/talent-solutions/candidate-experience",
    },
    faqs: [
      { q: "Can I register on the Talent Network?", a: "Not yet. The platform is in development. Any registration link will appear on this page only after the platform is released and verified." },
      { q: "When will it launch?", a: "A launch date has not been announced. This page will show the current status." },
      { q: "Will there be a fee for candidates?", a: "Candidate fee policies are subject to legal review and will be published before launch. Be cautious of anyone asking for payment in Sania’s name." },
      { q: "Someone sent me a Talent Network app link. Is it genuine?", a: "Sania has not released a Talent Network app. Official links will only be published on this page. Report suspicious links through the support request form." },
    ],
  },

  "campus-network": {
    key: "campus-network",
    metaDescription:
      "Sania Campus Network is a student and institution platform in development. Learn what it is intended to offer and how institutions can engage today.",
    hero: {
      eyebrow: "Digital Ecosystem · In Development",
      title: "Sania Campus Network",
      lead: "A platform in development intended to connect students and institutions with campus programs, internships and early-career pathways.",
    },
    purpose: [
      "Sania Campus Network is being designed to support Sania Educational Services and Skill Academy in working with institutions and their students.",
      "The platform is in development and is not yet available. " + SUBJECT_TO_CHANGE,
    ],
    plannedCapabilities: [
      { title: "Institution workspace", body: "Intended to help partner institutions coordinate campus programs with Sania." },
      { title: "Program and internship information", body: "Intended to show students the programs and internships available through their institution." },
      { title: "Student consent controls", body: "Intended to let students — and guardians where required — control how their information is used." },
      { title: "Career-readiness resources", body: "Intended to provide approved guidance materials for students." },
    ],
    eligibleAudience: [
      "Students at partner institutions",
      "Placement and career cell coordinators at partner institutions",
      "Training partners delivering programs through Skill Academy",
    ],
    privacyNote:
      "Some students may be under 18. Before launch, the platform will require age-appropriate safeguards, including verifiable guardian consent where the law requires it, and will be governed by the Student Privacy Notice. No student data is collected for this platform today.",
    fallback: {
      title: "Represent an institution?",
      body: "The Campus Network is not yet available. Institutions can explore partnership with Sania Educational Services now.",
      label: "Explore institutional partnership",
      href: "/partnerships/educational-institutions",
    },
    faqs: [
      { q: "Can students sign up now?", a: "No. The platform is in development. Students should speak to their institution’s placement or career cell about current Sania programs." },
      { q: "How will students under 18 be protected?", a: "The platform will apply age-appropriate safeguards and require guardian consent where the law requires it before any student data is processed." },
      { q: "Is the platform free for institutions?", a: "Commercial terms, if any, will be agreed with partner institutions and are not published here." },
      { q: "When will it launch?", a: "A launch date has not been announced. This page will show the current status." },
    ],
  },

  "employer-services": {
    key: "employer-services",
    metaDescription:
      "Sania Employer Services is a planned platform for employers using Sania workforce services. Learn what is planned and how to engage Sania today.",
    hero: {
      eyebrow: "Digital Ecosystem · Planned",
      title: "Sania Employer Services",
      lead: "A planned business-facing platform intended to support employers using Sania Talent Solutions, One Day Hiring and Payroll Solutions.",
    },
    purpose: [
      "Sania Employer Services is planned as a secure space for employers to manage their engagements with Sania’s workforce verticals.",
      "Development has not started for public release. " + SUBJECT_TO_CHANGE,
    ],
    plannedCapabilities: [
      { title: "Requirement management", body: "Intended to let employers raise and track hiring and staffing requirements." },
      { title: "Deployment visibility", body: "Intended to show shift and attendance information for flexible workforce engagements." },
      { title: "Payroll coordination", body: "Intended to support payroll inputs and reports, with access restricted to authorized users." },
      { title: "Organization-level access control", body: "Each employer would see only its own organization’s records, with role-based access for its users." },
    ],
    eligibleAudience: [
      "Employers with an active engagement with Sania Talent Solutions",
      "Employers using Sania One Day Hiring",
      "Employers using Sania Payroll Solutions, with restricted access for payroll data",
    ],
    privacyNote:
      "Workforce and payroll information is sensitive. Before release, the platform will be tested for organization-level isolation and restricted payroll access, and will be governed by the Workforce Privacy Notice and client agreements.",
    fallback: {
      title: "Need workforce support now?",
      body: "Employer Services is planned and not yet available. Submit a hiring requirement and the Talent Solutions team will respond.",
      label: "Submit a hiring requirement",
      href: "/enquiry/talent-solutions",
    },
    faqs: [
      { q: "Can existing clients log in?", a: "No. The platform is planned and has not been released. Existing clients should continue working with their Sania contact or raise a support request." },
      { q: "Will our data be separated from other employers?", a: "Yes, organization-level isolation is a release requirement. The platform will not launch until it has been tested." },
      { q: "When will it be available?", a: "No release date has been announced. This page will show the current status." },
      { q: "How do I get help with an existing engagement?", a: "Use the support request form and include your existing reference if you have one." },
    ],
  },

  "partner-ecosystem": {
    key: "partner-ecosystem",
    metaDescription:
      "Sania Partner Ecosystem is a planned platform for approved partners. Learn what is planned and how to explore partnership with Sania today.",
    hero: {
      eyebrow: "Digital Ecosystem · Planned",
      title: "Sania Partner Ecosystem",
      lead: "A planned platform intended to support approved partners across Sania’s seven partnership categories.",
    },
    purpose: [
      "Sania Partner Ecosystem is planned as a shared workspace for partners who have completed due diligence and signed an agreement with Sania.",
      "Development has not started for public release. " + SUBJECT_TO_CHANGE,
    ],
    plannedCapabilities: [
      { title: "Partner onboarding", body: "Intended to guide approved partners through agreed onboarding steps." },
      { title: "Referral coordination", body: "Intended to support permitted referrals between partners and Sania verticals, with an audit trail." },
      { title: "Resources and standards", body: "Intended to share approved operating standards and brand resources with partners." },
      { title: "Partner-level access control", body: "Each partner would see only information relevant to its own agreement." },
    ],
    eligibleAudience: [
      "Approved partners across the seven partnership categories",
      "Authorized Job Mitra hub operators, once hubs are active",
      "Approved international partners, within their authorized scope",
    ],
    privacyNote:
      "Partner access will be limited to approved partners and to the information needed under their agreement, as described in the Partner Privacy Notice.",
    fallback: {
      title: "Interested in partnering?",
      body: "The Partner Ecosystem is planned and not yet available. Explore the seven partnership types and submit an enquiry.",
      label: "Explore partnerships",
      href: "/partnerships",
    },
    faqs: [
      { q: "Can I apply to be a partner through the platform?", a: "Not yet. Partnership enquiries are made through the partnership pages on this website." },
      { q: "Will partners get access to candidate data?", a: "Only where an agreement permits it, with consent, and only for the agreed purpose." },
      { q: "When will it be available?", a: "No release date has been announced. This page will show the current status." },
      { q: "Is the platform required to become a partner?", a: "No. Partnerships are currently managed directly by the relevant Sania team." },
    ],
  },
};

export const platformHub: SimplePage = {
  eyebrow: "Digital Ecosystem",
  title: "Sania Digital Ecosystem",
  lead: "Four platforms are being developed in stages to connect candidates, students, employers and partners with Sania’s seven verticals. None of them is live yet — this page always shows their current status.",
  metaDescription:
    "Sania’s digital ecosystem: Talent Network and Campus Network (in development), Employer Services and Partner Ecosystem (planned). See status and alternatives.",
  sections: [
    {
      heading: "Four planned platforms",
      items: [
        { title: "Talent Network — In Development", body: "For candidates: discovering opportunities across Sania services." },
        { title: "Campus Network — In Development", body: "For students and institutions: campus programs and internships." },
        { title: "Employer Services — Planned", body: "For employers: managing engagements with Sania workforce verticals." },
        { title: "Partner Ecosystem — Planned", body: "For approved partners: onboarding, referrals and resources." },
      ],
    },
    {
      heading: "How releases work",
      body: [
        "Each platform is released only after its security, privacy and quality checks have passed and the business has approved it. Until then, this website shows its genuine status and offers a working alternative.",
        "Login or download links appear only after a platform has been released and its official address verified. Sania does not distribute apps through unofficial links.",
      ],
    },
    {
      heading: "What you can do today",
      points: [
        "Employers can submit a hiring, flexible workforce or payroll requirement.",
        "Institutions and training providers can explore partnership.",
        "Candidates can learn how Sania Talent Solutions works with candidates.",
        "Anyone can send a general enquiry or a support request.",
      ],
    },
  ],
  cta: {
    title: "Need help now?",
    body: "The right team can help through the enquiry centre while the platforms are developed.",
    label: "Contact Sania",
    href: "/contact",
  },
};
