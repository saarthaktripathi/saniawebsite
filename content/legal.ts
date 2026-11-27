import type { SimplePage } from "./types";

/**
 * Legal and privacy page drafts (PG-027 … PG-038). Workbook "Legal & Consent" LG-01 … LG-21.
 *
 * ALL TEXT HERE IS A DRAFT FOR QUALIFIED LEGAL REVIEW. It describes how the system actually
 * behaves so reviewers can approve or correct it; it is not legal advice and makes no claim of
 * regulatory compliance. Templates render LEGAL_DRAFT_NOTICE on every page until the
 * "Privacy & Legal" release gate is approved, and these pages stay noindex until then.
 *
 * When text changes materially, bump the matching NOTICE_VERSIONS entry so new consent records
 * reference the new version.
 */

export const LEGAL_DRAFT_NOTICE =
  "Draft for legal review: this page describes how this website currently handles information and is awaiting review by qualified legal professionals. It may change before final publication and is not legal advice.";

export const NOTICE_VERSIONS: Record<"corporate" | "candidates" | "partners" | "students" | "workforce", string> = {
  corporate: "corporate-notice/2026-11-draft-1",
  candidates: "candidate-notice/2026-11-draft-1",
  partners: "partner-notice/2026-11-draft-1",
  students: "student-notice/2026-11-draft-1",
  workforce: "workforce-notice/2026-11-draft-1",
};

const DPDP_STATUS =
  "India’s Digital Personal Data Protection Act, 2023 and the Digital Personal Data Protection Rules, 2025 are being brought into force in phases. This notice will be reviewed and updated on the advice of qualified legal professionals as obligations apply.";

const PROCESSORS_PENDING =
  "Service providers that process personal data on Sania’s behalf (for example hosting, database and email delivery providers) will be listed here once they have been approved and appropriate agreements are in place.";

export const privacyPolicy: SimplePage = {
  eyebrow: "Privacy",
  title: "Privacy Notice",
  lead: "How Sania Job Bowl Pvt. Ltd. handles personal data submitted through this website.",
  metaDescription: "Draft privacy notice of Sania Job Bowl Pvt. Ltd. describing how website enquiry data is collected, used and protected.",
  sections: [
    {
      heading: "Who we are",
      body: [
        "This website is operated by Sania Job Bowl Pvt. Ltd. (“Sania”). Verified registered office and contact details will be published on the Corporate Information page after verification.",
      ],
    },
    {
      heading: "What we collect through this website",
      points: [
        "Contact details you enter in an enquiry form: name, email address, phone number, organization (where asked) and city.",
        "The details you provide about your requirement in the form’s specific fields.",
        "Your acknowledgement of this notice, recorded with the notice version and time.",
        "Your optional choice about receiving updates, recorded separately.",
        "Technical information needed to protect the service, such as a hashed (not raw) network address used for abuse prevention.",
      ],
    },
    {
      heading: "What we do not collect through public forms",
      points: [
        "Identity documents, bank details, salary details of employees, resumes or other sensitive documents.",
        "Your precise location. Optional device location is processed only in your browser (see the Location Privacy notice).",
        "Information through advertising or analytics trackers — none are active on this website.",
      ],
    },
    {
      heading: "Why we use it",
      points: [
        "To respond to your enquiry and route it to the responsible team.",
        "To keep a record of the enquiry, its status and our communication with you.",
        "To send you updates, only if you have separately chosen to receive them.",
        "To protect the website against abuse and to meet legal obligations.",
      ],
    },
    {
      heading: "How it is stored and who can see it",
      body: [
        "Enquiries are stored in Sania’s customer relationship management (CRM) database. Access is limited to authorized staff whose role requires it. Payroll-related and privacy-related enquiries are restricted to specifically authorized staff. Administrative access is logged.",
        "Sania does not sell personal data. Information is shared between Sania verticals only where you ask for a related service or agree to a referral.",
        PROCESSORS_PENDING,
      ],
    },
    {
      heading: "How long we keep it",
      body: [
        "Enquiry records are kept for as long as needed to respond and to maintain an accurate business record, and are then deleted or anonymised. Specific retention periods will be confirmed following legal review.",
      ],
    },
    {
      heading: "Your choices and rights",
      points: [
        "Withdraw or change your communication permission at any time on the Communication Preferences page.",
        "Request access to, correction of or erasure of your information on the Data Rights Requests page.",
        "Raise a grievance about how your information was handled on the Grievance page.",
      ],
    },
    {
      heading: "Changes and legal status",
      body: [
        DPDP_STATUS,
        "Each version of this notice is identified by a version code. Consent records store the version that was shown to you.",
      ],
    },
  ],
  cta: {
    title: "Exercise your rights",
    body: "Make an access, correction, erasure or consent withdrawal request.",
    label: "Make a data rights request",
    href: "/privacy/requests",
  },
};

export const privacyCandidates: SimplePage = {
  eyebrow: "Privacy",
  title: "Candidate Privacy Notice",
  lead: "How Sania handles information about candidates and job seekers.",
  metaDescription: "Draft candidate privacy notice from Sania Job Bowl describing recruitment use and sharing of candidate information.",
  sections: [
    {
      heading: "Scope",
      body: [
        "This notice applies to people who contact Sania about employment opportunities, including through the careers enquiry form, and to candidates supported by Sania recruitment services.",
      ],
    },
    {
      heading: "Information through this website",
      body: [
        "The careers enquiry form collects your name, contact details, the role you are interested in, your experience band and a short message. It does not accept identity documents, bank details or resumes.",
      ],
    },
    {
      heading: "Sharing with employers",
      body: [
        "Sania shares a candidate’s profile with a prospective employer only for a specific opportunity and only with the candidate’s consent. Candidate information is not shared with other Sania verticals unless the candidate asks for a related service or agrees to a referral.",
      ],
    },
    {
      heading: "Fair recruitment",
      points: [
        "Sania does not promise or guarantee employment.",
        "Decisions about candidates are made by people, not automated systems.",
        "A candidate fee policy will be published after legal review. Be cautious of anyone asking for payment in Sania’s name.",
      ],
    },
    {
      heading: "Messaging",
      body: [
        "Sania does not currently send SMS or WhatsApp messages from this website. Any such channel will be introduced only after the applicable regulatory and platform requirements have been reviewed, and only with your permission where required.",
      ],
    },
    { heading: "Legal status", body: [DPDP_STATUS] },
  ],
  cta: {
    title: "Questions about your information?",
    body: "Make a data rights request and it will be tracked.",
    label: "Make a data rights request",
    href: "/privacy/requests",
  },
};

export const privacyStudents: SimplePage = {
  eyebrow: "Privacy",
  title: "Student Privacy Notice",
  lead: "How Sania will handle information about students in campus and skilling programs.",
  metaDescription: "Draft student privacy notice from Sania Job Bowl covering campus programs and safeguards for students under 18.",
  sections: [
    {
      heading: "Scope",
      body: [
        "This notice applies to students who take part in programs run with partner institutions through Sania Educational Services or Skill Academy. The Campus Network platform is in development and does not collect student data today.",
      ],
    },
    {
      heading: "Students under 18",
      points: [
        "Sania does not assume that all students are adults.",
        "Where a student is under 18, verifiable consent from a parent or lawful guardian will be obtained where the law requires it before personal data is processed.",
        "Information about students under 18 will not be used for tracking, behavioural monitoring or targeted advertising.",
      ],
    },
    {
      heading: "Sharing",
      body: [
        "Student information is shared between Sania, the institution and any employer or training partner only for purposes agreed in the institution’s MoU or agreement and with the required consent.",
      ],
    },
    { heading: "Legal status", body: [DPDP_STATUS] },
  ],
  cta: {
    title: "Questions about student data?",
    body: "Students, guardians and institutions can make a tracked request.",
    label: "Make a data rights request",
    href: "/privacy/requests",
  },
};

export const privacyWorkforce: SimplePage = {
  eyebrow: "Privacy",
  title: "Workforce Privacy Notice",
  lead: "How Sania will handle payroll, HR and attendance information for workers.",
  metaDescription: "Draft workforce privacy notice from Sania Job Bowl covering payroll, HR and attendance data.",
  sections: [
    {
      heading: "Scope",
      body: [
        "This notice applies to workers whose payroll, HR or attendance information Sania processes as part of a client engagement. Roles and responsibilities (including who decides how the data is used) depend on the engagement model and are set out in the client agreement.",
      ],
    },
    {
      heading: "No workforce data through this website",
      body: [
        "Payroll consultation enquiries do not collect employee salary, bank or identity details. Such information is handled only within an agreed engagement, through restricted systems.",
      ],
    },
    {
      heading: "Restricted access",
      points: [
        "Payroll information is accessible only to specifically authorized staff.",
        "Each employer can access only its own workforce’s information.",
        "Access to sensitive records is logged.",
      ],
    },
    { heading: "Legal status", body: [DPDP_STATUS] },
  ],
  cta: {
    title: "Questions about workforce data?",
    body: "Make a tracked data rights request.",
    label: "Make a data rights request",
    href: "/privacy/requests",
  },
};

export const privacyPartners: SimplePage = {
  eyebrow: "Privacy",
  title: "Partner Privacy Notice",
  lead: "How Sania handles information about partners and partnership applicants.",
  metaDescription: "Draft partner privacy notice from Sania Job Bowl covering partnership enquiries and due diligence data.",
  sections: [
    {
      heading: "What we collect",
      body: [
        "Partnership enquiry forms collect contact details, organization details and the information about your proposed collaboration requested on each form. Documents are not uploaded through the website.",
      ],
    },
    {
      heading: "Due diligence",
      body: [
        "If a partnership progresses, Sania may verify identity, registration, licences, accreditations and references. You will be told what is needed and why before it is requested.",
      ],
    },
    {
      heading: "Use and sharing",
      points: [
        "Used to review the enquiry, carry out due diligence and manage any resulting partnership.",
        "Shared only with Sania staff responsible for the partnership and, where required, with professional advisers.",
        "An enquiry is never treated as an approval.",
      ],
    },
    { heading: "Legal status", body: [DPDP_STATUS] },
  ],
  cta: {
    title: "Questions about your information?",
    body: "Make a tracked data rights request.",
    label: "Make a data rights request",
    href: "/privacy/requests",
  },
};

export const privacyLocation: SimplePage = {
  eyebrow: "Privacy",
  title: "Location Privacy",
  lead: "How the Find by City feature uses location.",
  metaDescription: "Draft location privacy notice: manual city search, optional on-device geolocation, and no storage of coordinates.",
  sections: [
    {
      heading: "Manual search is always available",
      body: ["You can search for your city by name. Location permission is never required to use this website."],
    },
    {
      heading: "Optional device location",
      points: [
        "If you choose “Use my location”, your browser asks for permission.",
        "If you allow it, your coordinates are compared with the list of cities in your browser to find the nearest listed city.",
        "Your coordinates are not sent to Sania’s servers and are not stored by Sania.",
        "If you deny permission, manual search continues to work.",
      ],
    },
    {
      heading: "City in forms",
      body: ["Enquiry forms may ask for a city or work location as text. This is stored with your enquiry so it can be routed to the right team."],
    },
  ],
  cta: {
    title: "Find services by city",
    body: "Search manually or use your location if you choose.",
    label: "Find by city",
    href: "/locations",
  },
};

export const privacyCookies: SimplePage = {
  eyebrow: "Privacy",
  title: "Cookies and Tracking",
  lead: "This website uses only strictly necessary cookies. No analytics or advertising trackers are active.",
  metaDescription: "Draft cookie policy of Sania Job Bowl: strictly necessary cookies only, no analytics or advertising pixels.",
  sections: [
    {
      heading: "Cookies we use",
      items: [
        { title: "Administration session cookies", body: "Set only when authorized Sania staff sign in to the internal administration area. They keep the session secure and expire automatically." },
        { title: "Security cookies", body: "Used where needed to protect sign-in and form submissions against abuse." },
      ],
    },
    {
      heading: "What we do not use",
      points: [
        "No analytics cookies or scripts.",
        "No advertising pixels or cross-site tracking.",
        "No third-party social media trackers.",
      ],
    },
    {
      heading: "Future changes",
      body: [
        "If Sania decides to use analytics in future, it will be introduced only after approval, it will be disclosed on this page first, and any permission required will be requested before it runs.",
      ],
    },
  ],
};

export const privacyChoices: SimplePage = {
  eyebrow: "Privacy",
  title: "Communication Preferences",
  lead: "Change or withdraw your permission to receive updates from Sania.",
  metaDescription: "Manage communication preferences and withdraw marketing permission given to Sania Job Bowl.",
  sections: [
    {
      heading: "How permissions work",
      points: [
        "Responding to your enquiry is separate from receiving updates. Withdrawing update permission does not cancel your enquiry.",
        "Permission to receive updates is optional and is never pre-selected.",
        "Each change is recorded with the time and the notice version.",
      ],
    },
    {
      heading: "Withdraw your permission",
      body: [
        "Enter the email address you used. Your withdrawal is recorded and applied to that address. You can withdraw at any time, as easily as you gave permission.",
      ],
    },
  ],
};

export const privacyRequests: SimplePage = {
  eyebrow: "Privacy",
  title: "Data Rights Requests",
  lead: "Ask to access, correct or erase your information, or withdraw consent.",
  metaDescription: "Make a data rights request to Sania Job Bowl: access, correction, erasure or consent withdrawal.",
  sections: [
    {
      heading: "What you can ask for",
      items: [
        { title: "Access", body: "A summary of the personal data Sania holds about you and how it is used." },
        { title: "Correction", body: "Correction or completion of inaccurate information." },
        { title: "Erasure", body: "Deletion of information that is no longer needed, where the law allows." },
        { title: "Withdraw consent", body: "Withdrawal of consent you previously gave." },
      ],
    },
    {
      heading: "What happens next",
      steps: [
        { title: "Submit", body: "Complete the request form. You will receive a reference number." },
        { title: "Verify", body: "Sania may need to verify your identity before acting, to protect your information." },
        { title: "Respond", body: "The privacy team responds within the timeframes that apply under the law." },
      ],
    },
    { heading: "Legal status", body: [DPDP_STATUS] },
  ],
};

export const termsOfUse: SimplePage = {
  eyebrow: "Legal",
  title: "Terms of Use",
  lead: "Conditions for using the Sania Job Bowl website.",
  metaDescription: "Draft terms of use for the Sania Job Bowl Pvt. Ltd. website.",
  sections: [
    {
      heading: "About these terms",
      body: [
        "This website is operated by Sania Job Bowl Pvt. Ltd. By using it, you agree to these terms. They apply to the website only and are separate from any agreement for Sania services.",
      ],
    },
    {
      heading: "Information on this website",
      points: [
        "Content is provided for general information about Sania and its verticals.",
        "Service availability, locations and platform status are shown as currently verified and may change.",
        "Nothing on this website is an offer of employment, a guarantee of placement, a franchise offer or a binding commercial proposal.",
      ],
    },
    {
      heading: "Acceptable use",
      points: [
        "Do not submit false information or information about another person without their permission.",
        "Do not attempt to disrupt, probe or gain unauthorized access to the website.",
        "Do not use automated tools to submit forms.",
      ],
    },
    {
      heading: "Intellectual property",
      body: [
        "The Sania name, logos and website content belong to Sania Job Bowl Pvt. Ltd. and may not be used without written permission.",
      ],
    },
    {
      heading: "Liability",
      body: [
        "Limitations of liability and governing law provisions are being finalised as part of legal review and will be published in the approved version of these terms.",
      ],
    },
  ],
};

export const grievance: SimplePage = {
  eyebrow: "Legal",
  title: "Grievance & Privacy Requests",
  lead: "Raise a grievance about how Sania handled your information or a service.",
  metaDescription: "Raise a grievance with Sania Job Bowl about personal data handling or a service.",
  sections: [
    {
      heading: "Grievance officer",
      body: [
        "Details of Sania’s grievance officer will be published after the appointment is confirmed. Until then, grievances submitted through this page are tracked and handled by the privacy and grievance team.",
      ],
    },
    {
      heading: "How grievances are handled",
      steps: [
        { title: "Submit", body: "Describe your grievance. You will receive a reference number once it is saved." },
        { title: "Acknowledge", body: "The privacy and grievance team acknowledges and reviews it." },
        { title: "Resolve", body: "The team responds within the timeframes that apply under the law, and tells you about any further options available to you." },
      ],
    },
    {
      heading: "Other requests",
      points: [
        "For access, correction or erasure of your information, use the Data Rights Requests page.",
        "For a service issue that is not a formal grievance, use the support request form.",
      ],
    },
  ],
};

export const security: SimplePage = {
  eyebrow: "Security",
  title: "Security Contact",
  lead: "How to report a security vulnerability in Sania’s website or systems.",
  metaDescription: "Report a security vulnerability to Sania Job Bowl responsibly through a tracked support request.",
  sections: [
    {
      heading: "How to report",
      body: [
        "Submit a support request and choose “Security vulnerability report” as the type of concern. Describe the issue, the affected page or system and the steps to reproduce it. You will receive a reference number.",
      ],
    },
    {
      heading: "Please",
      points: [
        "Do not access, change or delete data that does not belong to you.",
        "Do not run tests that could degrade or disrupt the service.",
        "Do not include other people’s personal data in your report.",
        "Give Sania reasonable time to investigate before disclosing the issue publicly.",
      ],
    },
    {
      heading: "What to expect",
      body: [
        "The report is reviewed by the people responsible for Sania’s technology. Sania does not currently operate a bug bounty programme and does not offer rewards for reports.",
      ],
    },
  ],
  cta: {
    title: "Report a vulnerability",
    body: "Choose “Security vulnerability report” as the concern type.",
    label: "Open a support request",
    href: "/enquiry/support",
  },
};
