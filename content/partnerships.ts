import type { PartnerKey, PartnershipContent, SimplePage } from "./types";

/**
 * Partnership content for the seven partnership routes (PG-087 … PG-093) and the hub (PG-007).
 * An enquiry or application never means approval: every partnership is subject to review,
 * due diligence and a written agreement signed by authorized representatives.
 */

const COMMON_REVIEW_DISCLOSURE =
  "Submitting an enquiry starts a review. It is not an approval, appointment, agreement or commitment by either party.";
const COMMON_AGREEMENT_DISCLOSURE =
  "Any partnership is formalised only through a written agreement signed by authorized representatives of both parties. Nothing on this website is an offer capable of acceptance.";
const COMMON_PAYMENT_DISCLOSURE =
  "Sania does not ask for payment to process a partnership enquiry. If anyone asks you to pay in connection with an enquiry, do not pay; report it through the support request form.";

export const partnerships: Record<PartnerKey, PartnershipContent> = {
  corporate: {
    key: "corporate",
    metaDescription:
      "Explore a corporate partnership with Sania Job Bowl: connected workforce collaboration across hiring, flexible staffing, payroll and skilling, subject to review and agreement.",
    hero: {
      eyebrow: "Corporate Partnerships",
      title: "One partner for connected workforce needs",
      lead: "For organizations that want a structured, longer-term collaboration across more than one Sania vertical — designed around your operations and agreed in writing.",
    },
    overview: [
      "A corporate partnership brings together the Sania verticals that are relevant to your organization under one coordinated relationship. Instead of engaging each service separately, you work with a defined point of contact who coordinates hiring, flexible workforce, payroll administration and skilling discussions where they apply.",
      "Every corporate partnership starts with a conversation about your needs and ends — if both parties agree — with a written agreement that sets out scope, responsibilities and commercial terms. The services included depend on what each vertical can verifiably support in your locations.",
    ],
    involves: [
      { title: "Needs assessment", body: "A structured discussion of your workforce plans, locations, timelines and the services you are considering." },
      { title: "Multi-vertical coordination", body: "Where more than one vertical is involved, Sania coordinates the relevant teams so your requirements are handled consistently." },
      { title: "Defined scope and responsibilities", body: "Roles, service levels and responsibilities of each party are agreed in writing before work begins." },
      { title: "Regular review", body: "Agreed review points to assess progress, address issues and adjust the scope where both parties agree." },
    ],
    idealProfile: [
      "Organizations with recurring or multi-location workforce requirements",
      "Businesses that need more than one service — for example hiring and payroll administration",
      "Teams with a named internal owner who can coordinate requirements and approvals",
      "Organizations operating in locations where Sania service availability can be confirmed",
    ],
    qualification: [
      "A registered business or institution with verifiable identity and registration details",
      "A clear description of the workforce needs and services being considered",
      "An authorized representative able to discuss scope and sign an agreement",
      "Willingness to complete Sania’s due diligence and agree written terms",
    ],
    process: [
      { title: "Submit an enquiry", body: "Share your organization’s details and the areas of collaboration you are considering." },
      { title: "Initial review", body: "The corporate partnerships team reviews the enquiry and contacts you if the requirement fits Sania’s current services." },
      { title: "Discovery discussion", body: "A detailed discussion of locations, volumes, timelines and the verticals involved." },
      { title: "Due diligence", body: "Both parties verify identity, registration and any information needed for the proposed scope." },
      { title: "Proposal and agreement", body: "Sania shares a proposal. Work begins only after a written agreement is signed by both parties." },
    ],
    dueDiligence: [
      "Verification of company registration and authorized signatory",
      "Confirmation of operating locations and the services Sania can support there",
      "Review of applicable legal and statutory responsibilities for the proposed engagement model",
      "Agreement on data handling, confidentiality and information security expectations",
    ],
    disclosures: [
      COMMON_REVIEW_DISCLOSURE,
      COMMON_AGREEMENT_DISCLOSURE,
      "Services, locations and timelines are confirmed individually for each engagement; availability in a location is not assumed.",
      COMMON_PAYMENT_DISCLOSURE,
    ],
    relatedVerticals: ["talent-solutions", "one-day-hiring", "payroll-solutions", "skill-academy"],
    related: ["technology", "recruitment", "educational-institutions"],
    faqs: [
      { q: "Do we need to use every Sania service?", a: "No. A corporate partnership includes only the services that are relevant to your organization and agreed in writing." },
      { q: "Does submitting the form create a partnership?", a: "No. The form starts a review. A partnership exists only once a written agreement has been signed by both parties." },
      { q: "Can you support all our locations?", a: "Service availability is confirmed location by location during the discovery discussion. Sania does not assume coverage in any location before it is verified." },
      { q: "Who will be our point of contact?", a: "A named contact is agreed as part of the partnership. Until then, your enquiry is handled by the corporate partnerships team." },
      { q: "How are commercial terms decided?", a: "Commercial terms depend on the agreed scope and are set out in the proposal and written agreement. They are not published on this website." },
    ],
  },

  "educational-institutions": {
    key: "educational-institutions",
    metaDescription:
      "Partner with Sania Educational Services as a college, university or institution to explore campus programs, internships and placement collaboration.",
    hero: {
      eyebrow: "Educational Institutions",
      title: "Connecting campuses with careers",
      lead: "For colleges, universities and institutions that want to strengthen students’ pathways into internships and employment through a structured collaboration.",
    },
    overview: [
      "Sania Educational Services works with institutions to connect students with career preparation, internships and employment opportunities. Institutional partnerships are developing, and each collaboration is designed with the institution around its programs, calendar and student needs.",
      "Collaborations are typically formalised through a memorandum of understanding (MoU) or agreement that sets out the activities, responsibilities and safeguards for students — including additional protections where students may be under 18.",
    ],
    involves: [
      { title: "Campus programs", body: "Career-readiness sessions, orientation and employability activities planned with the institution’s placement or training cell." },
      { title: "Internship pathways", body: "Coordination of internship opportunities with employers, subject to availability and the institution’s requirements." },
      { title: "Placement collaboration", body: "Connecting eligible students with relevant hiring opportunities through Sania Talent Solutions, where available." },
      { title: "Skilling links", body: "Where relevant, connecting students with training programs through Sania Skill Academy partners." },
    ],
    idealProfile: [
      "Universities, degree colleges, polytechnics, ITIs and senior secondary schools with a placement or career cell",
      "Institutions with a named coordinator for student programs",
      "Institutions that want structured, documented collaboration rather than one-off events",
    ],
    qualification: [
      "Recognised or affiliated institution with verifiable details",
      "An authorized representative able to agree an MoU or agreement",
      "Agreement to student data protection and consent requirements, including guardian consent where students are minors",
      "Clarity on the programs, student groups and timelines proposed",
    ],
    process: [
      { title: "Submit an enquiry", body: "Share institution details and your collaboration objective." },
      { title: "Introductory discussion", body: "The institutional partnerships team discusses your students’ needs and the activities that could help." },
      { title: "Verification", body: "Institution details, affiliations and the authorized representative are verified." },
      { title: "MoU or agreement", body: "Activities, responsibilities, student safeguards and data handling are documented and signed." },
      { title: "Program planning", body: "Activities are scheduled with the institution’s coordinator and reviewed after delivery." },
    ],
    dueDiligence: [
      "Verification of the institution’s recognition or affiliation",
      "Confirmation of the authorized signatory",
      "Agreement on student data handling, consent and age-appropriate safeguards",
      "Review of any employer or training partners involved in student activities",
    ],
    disclosures: [
      COMMON_REVIEW_DISCLOSURE,
      "Sania does not guarantee internships, placements or employment for any student.",
      "Student personal data is shared only as agreed in the MoU and with appropriate consent; guardian consent is required where students are minors.",
      COMMON_AGREEMENT_DISCLOSURE,
    ],
    relatedVerticals: ["educational-services", "skill-academy", "talent-solutions"],
    related: ["training-institutes", "corporate", "technology"],
    faqs: [
      { q: "Is there a cost for institutions?", a: "Any commercial terms depend on the activities agreed and are set out in the MoU or agreement. Nothing is charged for submitting an enquiry." },
      { q: "Do you guarantee placements for our students?", a: "No. Sania works to connect eligible students with opportunities, but placements depend on employers, availability and each student’s suitability." },
      { q: "How is student data protected?", a: "Student data is collected and shared only for agreed purposes, with consent, and with additional safeguards for students under 18. Details are documented in the agreement." },
      { q: "Can schools partner, or only colleges?", a: "Senior secondary schools can enquire. Activities for minors are limited to age-appropriate career guidance with guardian consent where required." },
      { q: "Where is the Campus Network platform?", a: "The Campus Network platform is in development. Collaboration currently happens directly with the institutional partnerships team." },
    ],
  },

  "training-institutes": {
    key: "training-institutes",
    metaDescription:
      "Become a Sania Skill Academy training partner: deliver programs that connect skilling with employment pathways, subject to verification and agreement.",
    hero: {
      eyebrow: "Training Institutes",
      title: "Skilling that leads somewhere",
      lead: "For training providers that want their programs connected to real employment pathways across the Sania ecosystem.",
    },
    overview: [
      "Sania Skill Academy is building a partner ecosystem of training providers. Partners deliver training; Sania works to connect learners who complete relevant programs with employment pathways through its other verticals, where opportunities exist.",
      "Accreditation and affiliation claims are verified before any partnership. Sania does not represent partner programs as Sania-accredited or government-certified unless that has been confirmed.",
    ],
    involves: [
      { title: "Program alignment", body: "Reviewing your programs against the roles and skills employers in the Sania network are asking for." },
      { title: "Learner pathways", body: "Connecting learners who complete relevant programs with opportunities through Talent Solutions, One Day Hiring or Job Mitra, where available." },
      { title: "Co-ordinated delivery", body: "Agreeing schedules, locations and responsibilities for any jointly promoted programs." },
      { title: "Quality review", body: "Agreed review points covering delivery quality, learner feedback and outcomes." },
    ],
    idealProfile: [
      "Established training providers with a track record they can evidence",
      "Providers delivering job-oriented programs in trades, services, technology or other employable skills",
      "Organizations able to provide trainers, facilities and learner records for their programs",
    ],
    qualification: [
      "Registered organization with verifiable identity and registration details",
      "Evidence of any accreditation or affiliation you hold",
      "Program outlines including duration, eligibility and assessment approach",
      "Agreement to learner data protection and consent requirements",
    ],
    process: [
      { title: "Submit an enquiry", body: "Share your specialties, credentials and an overview of your programs." },
      { title: "Program review", body: "The training partnerships team reviews the fit with current skills demand." },
      { title: "Credential verification", body: "Accreditations, affiliations and organization details are verified." },
      { title: "Agreement", body: "Scope, responsibilities, branding use and data handling are agreed in writing." },
      { title: "Launch and review", body: "Agreed programs begin and are reviewed at agreed intervals." },
    ],
    dueDiligence: [
      "Verification of registration and any accreditation or affiliation claimed",
      "Review of program content, trainer qualifications and facilities",
      "Confirmation of learner fee policies, which must be transparent to learners",
      "Agreement on learner data handling and consent",
    ],
    disclosures: [
      COMMON_REVIEW_DISCLOSURE,
      "Partner programs are not represented as Sania-accredited or certified unless confirmed in writing.",
      "Completion of a training program does not guarantee employment.",
      COMMON_AGREEMENT_DISCLOSURE,
    ],
    relatedVerticals: ["skill-academy", "educational-services", "talent-solutions", "job-mitra"],
    related: ["educational-institutions", "job-mitra-franchise", "technology"],
    faqs: [
      { q: "Will Sania accredit our programs?", a: "No. Sania does not accredit programs. Any accreditation you hold is verified, and partner programs are described accurately." },
      { q: "Do learners get guaranteed jobs?", a: "No. Sania works to connect eligible learners with opportunities, but employment depends on employers, availability and the learner’s suitability." },
      { q: "Can we use the Sania brand?", a: "Brand use is permitted only as agreed in writing and in line with the Sania brand guidelines." },
      { q: "Which training categories are you looking for?", a: "Priorities depend on current employer demand. Describe your specialties in the enquiry and the team will discuss fit." },
    ],
  },

  "job-mitra-franchise": {
    key: "job-mitra-franchise",
    metaDescription:
      "Register interest in operating a Sania Job Mitra employment assistance hub. The franchise network is in development; interest is subject to due diligence and agreement.",
    hero: {
      eyebrow: "Job Mitra Franchise",
      title: "Bring employment support to your community",
      lead: "For local entrepreneurs interested in operating a Sania Job Mitra employment assistance hub. The franchise network is in development.",
    },
    overview: [
      "Sania Job Mitra is designed as a network of local employment assistance hubs that help job seekers access opportunities and services across the Sania ecosystem. Each hub would be operated by an approved local partner under a written franchise agreement.",
      "The franchise network is in development. Registering interest helps Sania understand where there is demand and which applicants may be suitable. It is not an application approval, a franchise offer or a commitment by Sania.",
    ],
    involves: [
      { title: "Local hub operation", body: "Running a hub that helps job seekers understand and access opportunities, in line with Sania’s operating standards." },
      { title: "Connection to Sania services", body: "Referring job seekers and local employers to relevant Sania verticals, such as Talent Solutions, One Day Hiring and Skill Academy." },
      { title: "Standards and training", body: "Following agreed service standards, data protection rules and candidate-fair practices." },
      { title: "Ongoing review", body: "Regular review of hub operations against the franchise agreement." },
    ],
    idealProfile: [
      "Local entrepreneurs with business or community experience",
      "Applicants with suitable premises or the ability to arrange them",
      "People committed to fair, transparent treatment of job seekers",
      "Applicants in locations where a hub would serve genuine local demand",
    ],
    qualification: [
      "Verifiable identity and, where applicable, business registration",
      "Information about the proposed location and premises",
      "Relevant business experience",
      "Agreement to complete due diligence, background verification and written franchise terms",
    ],
    process: [
      { title: "Register interest", body: "Share your proposed location, premises availability, experience and objectives." },
      { title: "Initial screening", body: "The franchise development team reviews the location and your profile." },
      { title: "Discussion", body: "A conversation about the hub concept, responsibilities and the franchise terms once finalised." },
      { title: "Due diligence", body: "Identity, background, premises and financial suitability are verified." },
      { title: "Agreement", body: "A hub can operate only after a written franchise agreement is signed by both parties." },
    ],
    dueDiligence: [
      "Identity and background verification of the applicant and any business entity",
      "Inspection or verification of the proposed premises",
      "Review of local demand and suitability of the location",
      "Confirmation that the applicant accepts candidate-fair and data protection obligations",
    ],
    disclosures: [
      "Registering interest is not a franchise application approval, an offer of a franchise or a commitment by Sania.",
      "Franchise terms, including any fees, are disclosed only in the formal franchise documentation after screening. They are not published on this website.",
      "Do not make any payment to anyone on the basis of an enquiry. Sania does not collect payments through this website or through unsolicited calls or messages.",
      "Hub locations listed on this website are only those that are authorized and active; a hub is not a Sania corporate office.",
    ],
    relatedVerticals: ["job-mitra", "talent-solutions", "skill-academy", "one-day-hiring"],
    related: ["training-institutes", "recruitment", "corporate"],
    faqs: [
      { q: "How much does a Job Mitra franchise cost?", a: "Franchise terms are still being finalised and are not published. Any fees will be disclosed in formal franchise documentation after screening. Do not pay anyone on the basis of an enquiry." },
      { q: "Does registering interest mean I have been selected?", a: "No. Registering interest starts a review. A hub can operate only after due diligence and a signed franchise agreement." },
      { q: "Can I operate from home?", a: "Premises requirements will be set out in the franchise documentation. Tell us about your premises in the enquiry form." },
      { q: "Can a hub charge job seekers?", a: "Hub operators must follow the candidate fee policy set out in the franchise agreement. Sania does not permit unfair or undisclosed charges to job seekers." },
      { q: "Someone asked me to pay to secure a Job Mitra franchise. What should I do?", a: "Do not pay. Report it through the support request form so the team can investigate." },
    ],
  },

  recruitment: {
    key: "recruitment",
    metaDescription:
      "Collaborate with Sania Talent Solutions as a recruitment or sourcing partner, subject to verification of your agency’s authorization and practices.",
    hero: {
      eyebrow: "Recruitment Partners",
      title: "Collaborate on candidate sourcing",
      lead: "For recruitment and sourcing agencies that can extend reach into specific roles, industries or regions — working to shared standards for candidates and employers.",
    },
    overview: [
      "Recruitment partners collaborate with Sania Talent Solutions on candidate sourcing for agreed requirements. Partnerships help extend reach into roles, industries or regions where a partner has strong networks.",
      "Partners must follow candidate-fair practices and data protection requirements. Candidate information is shared only with consent and only for the agreed requirement.",
    ],
    involves: [
      { title: "Requirement-based sourcing", body: "Sourcing candidates for specific requirements agreed with Sania, rather than general database sharing." },
      { title: "Shared screening standards", body: "Following agreed screening and documentation standards before candidates are submitted." },
      { title: "Candidate consent", body: "Submitting candidates only with their informed consent for the specific opportunity." },
      { title: "Transparent terms", body: "Commercial terms, attribution and responsibilities agreed in writing before sourcing begins." },
    ],
    idealProfile: [
      "Registered recruitment or staffing agencies with verifiable operating history",
      "Agencies with specialist reach in particular roles, industries or locations",
      "Partners able to demonstrate candidate-fair practices and data protection controls",
    ],
    qualification: [
      "Business registration and any licences required for your recruitment activity",
      "A description of your sourcing specialties and operating locations",
      "Agreement not to charge candidates unfair or undisclosed fees",
      "Agreement to data protection, confidentiality and consent requirements",
    ],
    process: [
      { title: "Submit an enquiry", body: "Share your specialties, locations and authorization or experience details." },
      { title: "Fit review", body: "The recruitment partnerships team reviews your reach against current requirements." },
      { title: "Verification", body: "Registration, licences and references are verified." },
      { title: "Agreement", body: "Terms, standards and data handling are agreed in writing." },
      { title: "Requirement sharing", body: "Specific requirements are shared with you under the agreement." },
    ],
    dueDiligence: [
      "Verification of business registration and applicable licences",
      "Review of candidate fee practices and complaints history where available",
      "Assessment of data protection and confidentiality controls",
      "Reference checks where appropriate",
    ],
    disclosures: [
      COMMON_REVIEW_DISCLOSURE,
      "Partners must not represent themselves as Sania employees or offices.",
      "Candidates must not be promised employment or charged unfair or undisclosed fees.",
      COMMON_AGREEMENT_DISCLOSURE,
    ],
    relatedVerticals: ["talent-solutions", "one-day-hiring", "global-placements"],
    related: ["corporate", "international", "job-mitra-franchise"],
    faqs: [
      { q: "Will we get access to Sania’s candidate database?", a: "No. Collaboration is requirement-based. Candidate data is shared only with consent and only for an agreed purpose." },
      { q: "Can we work on overseas requirements?", a: "Only where the required authorization is held and verified for both parties. Overseas recruitment is a regulated activity." },
      { q: "How are commercial terms agreed?", a: "Terms are agreed in writing for each partnership and are not published on this website." },
      { q: "Can we use the Sania name when sourcing?", a: "Only as agreed in writing. Partners must not present themselves as Sania employees or offices." },
    ],
  },

  technology: {
    key: "technology",
    metaDescription:
      "Explore a technology partnership with Sania Job Bowl: integrations, platforms and services that support hiring, skilling, payroll and partner operations.",
    hero: {
      eyebrow: "Technology Partners",
      title: "Technology that serves people and process",
      lead: "For technology providers whose products or services could support Sania’s hiring, skilling, payroll and partner operations — securely and responsibly.",
    },
    overview: [
      "Sania’s digital ecosystem — Talent Network, Campus Network, Employer Services and Partner Ecosystem — is being developed in stages. Technology partners may help with integrations, components or implementation services as these platforms progress.",
      "Because the platforms will handle personal and, in some cases, workforce data, technology partnerships require security and data protection review before any data or system access is granted.",
    ],
    involves: [
      { title: "Integration", body: "Connecting your product with Sania systems through documented, secure interfaces." },
      { title: "Platform components", body: "Providing capabilities that support Sania’s planned digital platforms." },
      { title: "Implementation services", body: "Delivery support for agreed technology projects." },
      { title: "Security and data protection review", body: "Assessment of your security controls and data processing before any access is granted." },
    ],
    idealProfile: [
      "Established technology companies with documented security practices",
      "Providers of HR, payroll, assessment, learning, communication or identity technology",
      "Partners able to operate as a data processor under a written agreement where personal data is involved",
    ],
    qualification: [
      "Registered business with verifiable identity",
      "A clear description of the technology capability and collaboration type",
      "Willingness to complete a security and data protection assessment",
      "Ability to agree data processing terms where applicable",
    ],
    process: [
      { title: "Submit an enquiry", body: "Describe your capability, collaboration type and share your website or portfolio." },
      { title: "Technical review", body: "Sania’s technology team assesses relevance to current priorities." },
      { title: "Security assessment", body: "Security controls, hosting and data handling are reviewed." },
      { title: "Agreement", body: "Commercial, data processing and security terms are agreed in writing." },
      { title: "Pilot or implementation", body: "Agreed work begins, typically in a controlled, non-production environment first." },
    ],
    dueDiligence: [
      "Verification of company identity and ownership",
      "Security review covering access control, encryption, logging and incident response",
      "Data processing location, retention and sub-processor review",
      "Reference or portfolio checks where appropriate",
    ],
    disclosures: [
      COMMON_REVIEW_DISCLOSURE,
      "No access to Sania systems or data is granted until security review and written agreements are complete.",
      "Sania’s digital platforms are in development or planned; partner involvement does not imply a release date.",
      COMMON_AGREEMENT_DISCLOSURE,
    ],
    relatedVerticals: ["talent-solutions", "payroll-solutions", "skill-academy"],
    related: ["corporate", "educational-institutions", "training-institutes"],
    faqs: [
      { q: "Is Sania issuing tenders or RFPs?", a: "Not through this website. Technology needs are assessed case by case; submit an enquiry describing your capability." },
      { q: "Will you share data for a proof of concept?", a: "Personal data is not shared for evaluation. Any proof of concept uses non-production data unless agreed otherwise in writing after security review." },
      { q: "Do you have an API we can integrate with?", a: "Integration interfaces are designed as the platforms progress. Integration details are shared only under agreement." },
      { q: "How long does a review take?", a: "It depends on the scope and the security assessment required. The team will keep you informed after the initial review." },
    ],
  },

  international: {
    key: "international",
    metaDescription:
      "Explore an international partnership with Sania Job Bowl. All cross-border collaboration is subject to applicable authorization, verification and due diligence.",
    hero: {
      eyebrow: "International Partners",
      title: "Cross-border collaboration, done properly",
      lead: "For organizations outside India exploring partnership with Sania. International partnerships are developing and depend on applicable authorization and due diligence.",
    },
    overview: [
      "Sania Global Placements is a partnership initiative in development. International partners may include employers, licensed recruitment agencies and education or training organizations exploring collaboration with Sania.",
      "Overseas recruitment from India is a regulated activity. Sania undertakes regulated overseas recruitment activity only where the required authorization is held and verified. Until then, international enquiries are handled as partnership discussions only.",
    ],
    involves: [
      { title: "Partnership discussion", body: "Understanding your organization, the countries involved and the collaboration you propose." },
      { title: "Authorization review", body: "Confirming what authorizations each party holds and what activity they permit." },
      { title: "Due diligence", body: "Verification of identity, registration, licences and reputation of the international partner." },
      { title: "Agreed scope", body: "Any collaboration proceeds only within the scope permitted by applicable law and agreed in writing." },
    ],
    idealProfile: [
      "Direct employers with legitimate, documented workforce needs",
      "Recruitment agencies licensed in their own jurisdiction",
      "Education or training organizations seeking compliant collaboration",
      "Organizations committed to ethical recruitment and fair treatment of workers",
    ],
    qualification: [
      "Verifiable registration in the partner’s country",
      "Licences or authorizations relevant to the proposed activity, where applicable",
      "Commitment to ethical recruitment, including no recruitment fees charged to workers where prohibited",
      "Willingness to complete due diligence and agree written terms",
    ],
    process: [
      { title: "Submit an enquiry", body: "Share your country, partnership category, licence details where applicable and proposed cooperation." },
      { title: "Initial review", body: "The international partnerships team reviews the proposal." },
      { title: "Authorization and diligence", body: "Applicable authorizations and partner details are verified for both parties." },
      { title: "Legal review", body: "The proposed activity is reviewed against applicable Indian and overseas requirements." },
      { title: "Agreement", body: "Collaboration begins only after written agreement within the permitted scope." },
    ],
    dueDiligence: [
      "Verification of company registration and licences in the partner’s jurisdiction",
      "Confirmation of the authorization required in India for the proposed activity and whether it is held",
      "Review of worker protection, fee and contract practices",
      "Sanctions, reputation and reference checks where appropriate",
    ],
    disclosures: [
      COMMON_REVIEW_DISCLOSURE,
      "Sania undertakes regulated overseas recruitment activity only where the required authorization is held and verified.",
      "No commitment to recruit, deploy or place workers overseas is made through this website or through an enquiry.",
      COMMON_AGREEMENT_DISCLOSURE,
    ],
    relatedVerticals: ["global-placements", "talent-solutions", "educational-services"],
    related: ["recruitment", "corporate", "educational-institutions"],
    faqs: [
      { q: "Can Sania recruit workers from India for us now?", a: "Sania undertakes regulated overseas recruitment only where the required authorization is held and verified. Submit an enquiry and the team will explain what is currently possible." },
      { q: "Which countries do you work with?", a: "No countries are currently confirmed. Each enquiry is assessed individually." },
      { q: "We are a licensed agency abroad. Can we partner?", a: "You can submit an enquiry. Your licence and practices will be verified as part of due diligence." },
      { q: "Do workers pay fees?", a: "Sania does not support collaboration that charges workers unfair or prohibited fees. Fee practices are reviewed during due diligence." },
    ],
  },
};

export const partnershipHub: SimplePage = {
  eyebrow: "Partnerships",
  title: "Corporate & Institutional Partnerships",
  lead: "Seven ways to collaborate with Sania Job Bowl — each with its own requirements, review process and safeguards. Every partnership begins with an enquiry and is confirmed only through a written agreement.",
  metaDescription:
    "Explore seven partnership types with Sania Job Bowl: corporate, educational institutions, training institutes, Job Mitra franchise, recruitment, technology and international partners.",
  sections: [
    {
      heading: "Seven partnership types",
      items: [
        { title: "Corporate", body: "Strategic, multi-service collaboration for organizations with connected workforce needs." },
        { title: "Educational Institutions", body: "Campus programs, internships and placement collaboration with colleges and universities." },
        { title: "Training Institutes", body: "Training providers connecting skilling programs with employment pathways." },
        { title: "Job Mitra Franchise", body: "Local entrepreneurs interested in operating an employment assistance hub." },
        { title: "Recruitment Partners", body: "Agencies collaborating on requirement-based candidate sourcing." },
        { title: "Technology Partners", body: "Providers supporting hiring, skilling, payroll and partner operations." },
        { title: "International Partners", body: "Organizations outside India exploring authorized cross-border collaboration." },
      ],
    },
    {
      heading: "What every partner needs",
      points: [
        "A verifiable organization or individual identity, and registration where applicable",
        "An authorized representative able to agree written terms",
        "Any licences, accreditations or authorizations relevant to the proposed activity",
        "Commitment to fair treatment of candidates, learners and workers",
        "Agreement to Sania’s data protection, confidentiality and consent requirements",
      ],
    },
    {
      heading: "How the partnership process works",
      steps: [
        { title: "Choose your partnership type", body: "Read the requirements for the partnership that fits your organization." },
        { title: "Submit an enquiry", body: "Use the dedicated form for that partnership type so it reaches the right team." },
        { title: "Review", body: "The responsible team reviews your enquiry and contacts you if there is a fit." },
        { title: "Due diligence", body: "Identity, credentials and any authorizations are verified." },
        { title: "Written agreement", body: "A partnership exists only once a written agreement is signed by both parties." },
      ],
    },
    {
      heading: "Important to know",
      points: [
        "An enquiry or application is never an approval.",
        "Sania does not ask for payment to process a partnership enquiry.",
        "Partners may not present themselves as Sania offices or employees unless agreed in writing.",
      ],
    },
  ],
  cta: {
    title: "Not sure which partnership fits?",
    body: "Send a general enquiry and it will be directed to the right partnerships team.",
    label: "Send a general enquiry",
    href: "/enquiry/general",
  },
};
