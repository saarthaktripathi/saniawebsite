import { messaging } from "@/config/brand";
import type { SimplePage } from "./types";

/**
 * Corporate, business, support and discovery page copy.
 * Verified company facts (leadership, CIN, registered office, GST, contacts) are NOT written here;
 * they are published from the admin registries only after verification (workbook V3-003, V3-004).
 * The seven verticals are described as business verticals — the legal structure is unverified.
 */

export const about: SimplePage = {
  eyebrow: "About Sania",
  title: "Our Company and Purpose",
  lead: messaging.overview,
  metaDescription:
    "About Sania Job Bowl Pvt. Ltd.: our purpose, mission, vision and how seven specialised business verticals work together as one connected ecosystem.",
  sections: [
    {
      heading: "Who we are",
      body: [
        "Sania Job Bowl Pvt. Ltd. is a recruitment company that helps solve short-term, long-term and international hiring needs. We connect job seekers and employers through tech-driven, easy-to-use solutions.",
        "Our platform brings everything together — from job placements and skill training to payroll services and hiring support — to make the process faster, simpler and more effective for everyone.",
      ],
    },
    {
      heading: messaging.ecosystem,
      body: [
        "Sania Job Bowl is the parent corporate identity. Seven specialised business verticals each focus on a key part of the employment journey, and they work together under one brand so that employers, candidates, institutions and partners can find connected support.",
      ],
      items: [
        { title: "Sania Talent Solutions", body: "Recruitment and candidate sourcing." },
        { title: "Sania One Day Hiring", body: "One-day, event and recurring staffing." },
        { title: "Sania Payroll Solutions", body: "Payroll and workforce administration." },
        { title: "Sania Global Placements", body: "International employer partnerships." },
        { title: "Sania Educational Services", body: "Institutional and campus programs." },
        { title: "Sania Skill Academy", body: "Training partnerships." },
        { title: "Sania Job Mitra", body: "Local employment assistance hubs." },
      ],
    },
    {
      heading: "Mission",
      body: [messaging.mission],
    },
    {
      heading: "Vision",
      body: [messaging.vision],
    },
    {
      heading: "What guides us",
      items: [
        { title: "A smile in every job", body: "Work should fit people’s lives. We aim for outcomes that work for both people and employers." },
        { title: "Human touch, tech precision", body: "Technology should make hiring simpler, while people remain responsible for decisions that affect people." },
        { title: "Transparency", body: "We describe our services, their status and their limits honestly, including what is still in development." },
        { title: "Connected, not combined", body: "Our verticals refer and collaborate where it helps you, while information is shared only with consent and for a clear purpose." },
      ],
    },
    {
      heading: "Our operating principle",
      body: [
        "Every service, location and partnership described on this website is published only once it has been verified by the responsible team. Where something is still developing, we say so and offer a working alternative.",
      ],
    },
  ],
  cta: {
    title: "Explore the seven verticals",
    body: "See how each vertical supports a different part of the employment journey.",
    label: "Explore verticals",
    href: "/verticals",
  },
};

export const leadership: SimplePage = {
  eyebrow: "Leadership",
  title: "Leadership",
  lead: "Sania Job Bowl’s leadership profiles will be published here once they have been verified and approved for publication.",
  metaDescription: "Leadership of Sania Job Bowl Pvt. Ltd. Verified leadership profiles will be published after approval.",
  sections: [
    {
      heading: "Profiles being verified",
      body: [
        "We publish leadership biographies, appointments and photographs only after they have been verified and approved, with the individuals’ written permission for their information and images to appear.",
        "Until then, please contact Sania through the general enquiry form and your message will be directed to the appropriate person.",
      ],
    },
  ],
  cta: {
    title: "Contact Sania",
    body: "Reach the right team through the enquiry centre.",
    label: "Contact Sania",
    href: "/contact",
  },
};

export const companyProfile: SimplePage = {
  eyebrow: "Company Profile",
  title: "Company Profile",
  lead: messaging.summary,
  metaDescription:
    "Company profile of Sania Job Bowl Pvt. Ltd.: an integrated workforce and employment solutions company with seven business verticals.",
  sections: [
    {
      heading: "At a glance",
      items: [
        { title: "Company", body: "Sania Job Bowl Pvt. Ltd." },
        { title: "Focus", body: "Integrated workforce and employment solutions: hiring, skilling, payroll and placement." },
        { title: "Structure", body: "One parent corporate identity with seven specialised business verticals." },
        { title: "Positioning", body: messaging.positioning },
      ],
    },
    {
      heading: "What we offer",
      points: [
        "Recruitment and candidate sourcing for employers",
        "One-day, event and recurring flexible staffing",
        "Payroll and workforce administration consultation",
        "International employer partnerships, subject to authorization",
        "Institutional and campus programs",
        "Training partnerships that connect skilling with employment",
        "Local employment assistance hubs through the Job Mitra network in development",
      ],
    },
    {
      heading: "Downloadable company information",
      body: [
        "An approved downloadable company profile will be published here after it has been reviewed. Organizations that need company information for vendor registration can request it through the general enquiry form.",
      ],
    },
  ],
  cta: {
    title: "Request company information",
    body: "Tell us what you need and the right team will respond.",
    label: "Send a general enquiry",
    href: "/enquiry/general",
  },
};

export const corporateInformation: SimplePage = {
  eyebrow: "Corporate Information",
  title: "Corporate Information",
  lead: "Statutory company details are published here only after they have been checked against official records.",
  metaDescription:
    "Corporate information for Sania Job Bowl Pvt. Ltd. Registered details are published after verification against official records.",
  sections: [
    {
      heading: "Legal name",
      body: ["Sania Job Bowl Pvt. Ltd."],
    },
    {
      heading: "Registration details",
      body: [
        "The Corporate Identification Number (CIN), registered office address and GST registration will be published here once they have been verified against official records and approved for publication.",
        "If you need these details for contracting or vendor registration before then, please request them through the general enquiry form.",
      ],
    },
    {
      heading: "Business verticals",
      body: [
        "Sania Talent Solutions, Sania One Day Hiring, Sania Payroll Solutions, Sania Global Placements, Sania Educational Services, Sania Skill Academy and Sania Job Mitra are business verticals of Sania Job Bowl. Their individual legal and regulatory details, where applicable, will be published after verification.",
      ],
    },
  ],
  cta: {
    title: "Need verified company details?",
    body: "Request them and the team will respond.",
    label: "Contact Sania",
    href: "/contact",
  },
};

export const careers: SimplePage = {
  eyebrow: "Careers",
  title: "Careers at Sania Job Bowl",
  lead: "Help build an employment ecosystem that puts a smile in every job.",
  metaDescription:
    "Careers at Sania Job Bowl. Approved openings are published here; you can also send a careers enquiry.",
  sections: [
    {
      heading: "Current openings",
      body: [
        "Approved internal openings will be listed here. There are no openings published at the moment.",
        "You are welcome to send a short careers enquiry describing the role you are interested in and your experience. The HR team reviews every enquiry.",
      ],
    },
    {
      heading: "Working at Sania",
      items: [
        { title: "Purposeful work", body: "Every vertical exists to help people find work and help organizations build their workforce." },
        { title: "Connected teams", body: "Teams across seven verticals collaborate to serve employers, candidates, institutions and partners." },
        { title: "Human touch, tech precision", body: "We combine people-first service with practical technology." },
      ],
    },
    {
      heading: "Protect yourself",
      points: [
        "Sania does not ask candidates to pay for internal job applications.",
        "Do not send identity documents, bank details or other sensitive information through the careers enquiry form.",
        "If someone offers you a Sania job in exchange for payment, do not pay and report it through the support request form.",
      ],
    },
  ],
  cta: {
    title: "Interested in joining Sania?",
    body: "Send a careers enquiry with the role you are interested in.",
    label: "Send a careers enquiry",
    href: "/enquiry/careers",
  },
};

export const insightsIntro: SimplePage = {
  eyebrow: "Insights",
  title: "Insights",
  lead: "Perspectives on hiring, skilling, payroll and the world of work from across the Sania ecosystem.",
  metaDescription: "Insights from Sania Job Bowl on hiring, skilling, payroll and employment. Articles are published after editorial review.",
  sections: [
    {
      heading: "Editorial standards",
      body: [
        "Every article is reviewed by an editor before publication and names its author and sources. Articles are not published until they have been approved.",
      ],
    },
  ],
};

export const business: SimplePage = {
  eyebrow: "Business Solutions",
  title: "Business Solutions",
  lead: "Workforce support for organizations — from hiring and flexible staffing to payroll administration and skilling partnerships.",
  metaDescription:
    "Business solutions from Sania Job Bowl: recruitment, flexible staffing, payroll consultation, skilling and partnerships for employers.",
  sections: [
    {
      heading: "Find the right service",
      items: [
        { title: "Hire for permanent or long-term roles", body: "Sania Talent Solutions supports recruitment and candidate sourcing." },
        { title: "Cover a day, an event or recurring shifts", body: "Sania One Day Hiring supports one-day, event and recurring staffing in supported locations." },
        { title: "Administer payroll", body: "Sania Payroll Solutions offers consultation on payroll and workforce administration; operating scope is confirmed during consultation." },
        { title: "Build skills for your workforce", body: "Sania Skill Academy works with training partners on programs linked to employment." },
        { title: "Collaborate across services", body: "A corporate partnership coordinates more than one vertical under one relationship." },
      ],
    },
    {
      heading: "How engagements start",
      steps: [
        { title: "Share your requirement", body: "Use the enquiry form for the relevant service." },
        { title: "Review", body: "The responsible team reviews your requirement and confirms availability in your location." },
        { title: "Proposal", body: "If there is a fit, Sania shares a proposal setting out scope and terms." },
        { title: "Agreement", body: "Work begins after both parties agree in writing." },
      ],
    },
    {
      heading: "Where we operate",
      body: [
        "Service availability varies by vertical and location and is confirmed for each requirement. See business in India and international business for more detail.",
      ],
    },
  ],
  cta: {
    title: "Tell us what you need",
    body: "Submit a hiring requirement and the Talent Solutions team will respond.",
    label: "Submit a hiring requirement",
    href: "/enquiry/talent-solutions",
  },
};

export const businessIndia: SimplePage = {
  eyebrow: "Business Solutions",
  title: "Business in India",
  lead: "Sania’s workforce services for organizations operating in India, confirmed location by location.",
  metaDescription:
    "Sania Job Bowl business services in India: recruitment, flexible staffing and payroll consultation, with availability confirmed for each location.",
  sections: [
    {
      heading: "Services for Indian organizations",
      items: [
        { title: "Recruitment", body: "Sania Talent Solutions — operating service, with availability confirmed for each requirement." },
        { title: "Flexible staffing", body: "Sania One Day Hiring — operating in supported locations." },
        { title: "Payroll consultation", body: "Sania Payroll Solutions — consultation available; operating scope confirmed during consultation." },
        { title: "Campus and skilling partnerships", body: "Sania Educational Services and Skill Academy — partnerships developing." },
      ],
    },
    {
      heading: "Regional coverage",
      body: [
        "Sania publishes a location as served only after the responsible team has verified it. Use Find by City to see verified locations, or submit your requirement and availability will be confirmed for your location.",
      ],
    },
  ],
  cta: {
    title: "Check availability in your city",
    body: "Search verified locations, or submit your requirement for confirmation.",
    label: "Find by city",
    href: "/locations",
  },
};

export const businessInternational: SimplePage = {
  eyebrow: "Business Solutions",
  title: "International Business",
  lead: "International collaboration through Sania Global Placements is a partnership initiative in development and depends on applicable authorization.",
  metaDescription:
    "International business with Sania Job Bowl: partnership initiative in development, subject to authorization, verification and due diligence.",
  sections: [
    {
      heading: "Current scope",
      body: [
        "Sania welcomes enquiries from international employers, licensed agencies and education or training organizations. At this stage, international enquiries are handled as partnership discussions.",
        "Overseas recruitment from India is a regulated activity. Sania undertakes regulated overseas recruitment activity only where the required authorization is held and verified.",
      ],
    },
    {
      heading: "Limitations",
      points: [
        "No countries or international clients are currently confirmed.",
        "No commitment to recruit, deploy or place workers overseas is made through this website.",
        "All partners are subject to due diligence, including verification of licences in their jurisdiction.",
      ],
    },
  ],
  cta: {
    title: "Start an international conversation",
    body: "Share your organization’s details and proposed collaboration.",
    label: "Send an international business enquiry",
    href: "/enquiry/global-placements",
  },
};

export const contact: SimplePage = {
  eyebrow: "Contact",
  title: "Contact Sania Job Bowl",
  lead: "Choose the team that matches your need. Each form goes directly to the responsible team, and you will receive a reference number once your enquiry is saved.",
  metaDescription:
    "Contact Sania Job Bowl. Choose the right enquiry form for hiring, flexible staffing, payroll, partnerships, careers or support.",
  sections: [
    {
      heading: "Which form should I use?",
      items: [
        { title: "I need to hire", body: "Use the Talent Solutions hiring requirement form." },
        { title: "I need workers for a day, event or shifts", body: "Use the One Day Hiring workforce requirement form." },
        { title: "I need help with payroll", body: "Use the Payroll Solutions consultation form." },
        { title: "I represent an international organization", body: "Use the international business enquiry form." },
        { title: "I want to partner with Sania", body: "Choose your partnership type on the partnerships page." },
        { title: "I want to work at Sania", body: "Use the careers enquiry form." },
        { title: "I am an existing client, candidate or partner with an issue", body: "Use the support request form." },
        { title: "I have a privacy request or grievance", body: "Use the data rights request or grievance page." },
        { title: "Something else", body: "Use the general enquiry form." },
      ],
    },
    {
      heading: "Phone, email and office details",
      body: [
        "Department phone numbers, email addresses and office details are published only after they have been verified and staffed. Until then, the forms on this website are the official way to reach Sania.",
      ],
    },
  ],
  cta: {
    title: "Not sure where to start?",
    body: "Send a general enquiry and it will be directed to the right team.",
    label: "Send a general enquiry",
    href: "/enquiry/general",
  },
};

export const support: SimplePage = {
  eyebrow: "Support",
  title: "Support & Service Issues",
  lead: "For existing clients, candidates and partners who need help with a Sania service.",
  metaDescription:
    "Get support from Sania Job Bowl. Raise a service support request and receive a reference number to track it.",
  sections: [
    {
      heading: "How support works",
      steps: [
        { title: "Raise a request", body: "Use the support request form. Include your existing reference if you have one." },
        { title: "Receive a reference", body: "Once your request is saved, you will see a reference number. Keep it for follow-up." },
        { title: "Review and response", body: "The customer support team reviews the request and contacts you." },
        { title: "Escalation", body: "If the issue is not resolved, reply with your reference and it will be escalated within the support team." },
      ],
    },
    {
      heading: "Before you submit",
      points: [
        "Never share passwords, one-time codes or bank details.",
        "For privacy requests, use the data rights request page.",
        "For formal complaints about how your information was handled, use the grievance page.",
        "To report a security vulnerability, choose “Security vulnerability report” as the concern type.",
      ],
    },
  ],
  cta: {
    title: "Raise a support request",
    body: "Describe the issue and the team will respond.",
    label: "Open a support request",
    href: "/enquiry/support",
  },
};

export const verticalsHub: SimplePage = {
  eyebrow: "Our Verticals",
  title: "Our Seven Verticals",
  lead: messaging.ecosystem,
  metaDescription:
    "Sania Job Bowl’s seven business verticals: Talent Solutions, One Day Hiring, Payroll Solutions, Global Placements, Educational Services, Skill Academy and Job Mitra.",
  sections: [
    {
      heading: "How the verticals connect",
      body: [
        "Each vertical focuses on one part of the employment journey — hiring, flexible work, payroll, international partnerships, education, skilling and local access. Together they let Sania refer you to related support when it helps, with your consent and without automatically sharing your information between teams.",
        "Each vertical shows its current status. Some are operating in supported locations; others are developing. Availability is always confirmed for your requirement.",
      ],
    },
  ],
  cta: {
    title: "Not sure which vertical fits?",
    body: "Answer a few questions and we will point you to the right service.",
    label: "Find your Sania solution",
    href: "/find-your-sania-solution",
  },
};

export const finder: SimplePage = {
  eyebrow: "Guided Solution Finder",
  title: "Find your Sania solution",
  lead: "Tell us who you are and what you need, and we will point you to the right vertical, platform or enquiry form.",
  metaDescription:
    "Find the right Sania Job Bowl service for employers, candidates, students, institutions, trainers, franchise applicants and partners.",
  sections: [
    {
      heading: "How it works",
      body: [
        "Choose the description that best fits you. We will suggest the most relevant service and the next step. Nothing you select here is stored.",
      ],
    },
  ],
};

export const locationsIntro: SimplePage = {
  eyebrow: "Find by City",
  title: "Find Sania services by city",
  lead: "Search for your city to see which Sania services have been verified there. Location is optional — you can always search manually.",
  metaDescription:
    "Find Sania Job Bowl services by city. Only verified locations and service availability are shown.",
  sections: [
    {
      heading: "What you will see",
      points: [
        "Only cities where service availability has been verified by the responsible team",
        "The difference between corporate offices, authorized partner hubs and service-only areas",
        "An enquiry option if your city is not listed yet",
      ],
    },
    {
      heading: "Your location, your choice",
      body: [
        "If you choose to use your device location, it is processed in your browser to find the nearest listed city. Your coordinates are not sent to or stored by Sania.",
      ],
    },
  ],
  cta: {
    title: "City not listed?",
    body: "Submit your requirement and the team will confirm what is possible in your location.",
    label: "Send a general enquiry",
    href: "/enquiry/general",
  },
};

export const officesIntro: SimplePage = {
  eyebrow: "Verified Offices",
  title: "Verified Offices",
  lead: "Only staffed, verified Sania office locations are listed here.",
  metaDescription: "Verified Sania Job Bowl office locations. Offices are listed only after their address and staffing are verified.",
  sections: [
    {
      heading: "How offices are verified",
      body: [
        "An office is published only after its address, staffing, hours and contact details have been verified and approved. Partner hubs and service areas are listed separately and are not Sania corporate offices.",
      ],
    },
  ],
  cta: {
    title: "Need to reach Sania?",
    body: "Use the enquiry centre to reach the right team.",
    label: "Contact Sania",
    href: "/contact",
  },
};

export const jobMitraLocationsIntro: SimplePage = {
  eyebrow: "Job Mitra Hubs",
  title: "Sania Job Mitra hubs",
  lead: "Authorized, active Job Mitra employment assistance hubs are listed here. Hubs are operated by approved local partners and are not Sania corporate offices.",
  metaDescription:
    "Find authorized Sania Job Mitra employment assistance hubs. Only active, authorized hubs are listed.",
  sections: [
    {
      heading: "About hub listings",
      points: [
        "Only hubs with a signed franchise agreement and active status are listed.",
        "Each listing names the hub operator and the services available there.",
        "If a hub stops operating, it is removed from this list.",
        "Sania does not ask job seekers to pay to be listed or referred through a hub outside the published candidate fee policy.",
      ],
    },
  ],
  cta: {
    title: "Interested in running a hub?",
    body: "The Job Mitra franchise network is in development. Register your interest.",
    label: "Explore Job Mitra franchise",
    href: "/partnerships/job-mitra-franchise",
  },
};
