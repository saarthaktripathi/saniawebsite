import type { PlatformKey } from "@/content/types";

/**
 * Stakeholder discovery pathways (workbook "Journey Integration Gaps": Employer, Candidate,
 * Student, Institution, Trainer, Franchise, Partner). Each pathway lands on a real page or form;
 * unreleased platforms are shown with their true status and never as a login.
 */
export interface AudiencePath {
  key: string;
  label: string;
  heading: string;
  summary: string;
  primary: { label: string; href: string };
  destinations: { label: string; href: string; note: string }[];
  platform?: PlatformKey;
}

export const AUDIENCES: AudiencePath[] = [
  {
    key: "employer",
    label: "Employer",
    heading: "Hire, staff and run your workforce",
    summary: "Recruitment for open roles, flexible staffing for short-term needs and payroll administration support — qualified by the right team.",
    primary: { label: "Submit a hiring requirement", href: "/enquiry/talent-solutions" },
    destinations: [
      { label: "Sania Talent Solutions", href: "/verticals/talent-solutions", note: "Permanent, long-term and volume recruitment" },
      { label: "Sania One Day Hiring", href: "/verticals/one-day-hiring", note: "One-day, event and recurring staffing" },
      { label: "Sania Payroll Solutions", href: "/verticals/payroll-solutions", note: "Payroll and workforce administration consultation" },
      { label: "Business Solutions overview", href: "/business", note: "All employer services in one place" },
    ],
    platform: "employer-services",
  },
  {
    key: "candidate",
    label: "Candidate",
    heading: "Find work that fits your life",
    summary: "Learn how Sania supports candidates, how to stay safe from recruitment fraud and where skilling can help.",
    primary: { label: "Candidate experience", href: "/verticals/talent-solutions/candidate-experience" },
    destinations: [
      { label: "How hiring works with Sania", href: "/verticals/talent-solutions/hiring-process", note: "What to expect at each stage" },
      { label: "Sania Skill Academy", href: "/verticals/skill-academy", note: "Skilling linked to employment pathways" },
      { label: "Sania Job Mitra", href: "/verticals/job-mitra/local-services", note: "Local employment assistance as hubs are authorized" },
      { label: "Careers at Sania", href: "/careers", note: "Work for Sania Job Bowl itself" },
    ],
    platform: "talent-network",
  },
  {
    key: "student",
    label: "Student",
    heading: "Start your career pathway",
    summary: "Campus programs, internships and pathways from education to employment, delivered through participating institutions.",
    primary: { label: "Student pathways", href: "/verticals/educational-services/student-pathways" },
    destinations: [
      { label: "Internships", href: "/verticals/educational-services/internships", note: "How internship opportunities are organised" },
      { label: "Campus programs", href: "/verticals/educational-services/campus-programs", note: "Programs delivered with institutions" },
      { label: "Skills to employment", href: "/verticals/skill-academy/skills-to-employment", note: "Training that leads towards work" },
      { label: "Student privacy", href: "/privacy/students", note: "How student information is protected" },
    ],
    platform: "campus-network",
  },
  {
    key: "institution",
    label: "Institution",
    heading: "Partner with Sania as an institution",
    summary: "Colleges and universities can explore campus programs, internships and placement collaboration under a written MoU.",
    primary: { label: "Institutional partnership enquiry", href: "/enquiry/partners/educational-institutions" },
    destinations: [
      { label: "Educational institutions partnership", href: "/partnerships/educational-institutions", note: "Qualification, process and due diligence" },
      { label: "Institutional partnerships", href: "/verticals/educational-services/institutional-partnerships", note: "What collaboration involves" },
      { label: "MoU process", href: "/verticals/educational-services/mou-process", note: "How agreements are reached" },
    ],
    platform: "campus-network",
  },
  {
    key: "trainer",
    label: "Trainer",
    heading: "Deliver training that leads to work",
    summary: "Training providers can explore partnership with Sania Skill Academy, subject to qualification and verification.",
    primary: { label: "Training partnership enquiry", href: "/enquiry/partners/training-institutes" },
    destinations: [
      { label: "Training institutes partnership", href: "/partnerships/training-institutes", note: "Who qualifies and how review works" },
      { label: "Training partners", href: "/verticals/skill-academy/training-partners", note: "Role of partners in Skill Academy" },
      { label: "Partner qualification", href: "/verticals/skill-academy/qualification", note: "Credentials and verification" },
    ],
  },
  {
    key: "franchise",
    label: "Franchise applicant",
    heading: "Explore a Job Mitra employment hub",
    summary: "Local entrepreneurs can register interest in operating a Sania Job Mitra hub. Registering interest is not an approval.",
    primary: { label: "Register franchise interest", href: "/enquiry/partners/job-mitra-franchise" },
    destinations: [
      { label: "Job Mitra franchise partnership", href: "/partnerships/job-mitra-franchise", note: "Process, due diligence and disclosures" },
      { label: "Franchise eligibility", href: "/verticals/job-mitra/franchise-eligibility", note: "What applicants need" },
      { label: "Employment hub concept", href: "/verticals/job-mitra/employment-hub-concept", note: "What a hub does" },
    ],
    platform: "partner-ecosystem",
  },
  {
    key: "partner",
    label: "Business partner",
    heading: "Collaborate with Sania",
    summary: "Corporate, recruitment, technology and international organizations can explore partnership — always subject to review and agreement.",
    primary: { label: "Explore partnerships", href: "/partnerships" },
    destinations: [
      { label: "Corporate partnerships", href: "/partnerships/corporate", note: "Strategic and multi-service collaboration" },
      { label: "Recruitment partners", href: "/partnerships/recruitment", note: "Sourcing collaboration" },
      { label: "Technology partners", href: "/partnerships/technology", note: "Products and integrations" },
      { label: "International partners", href: "/partnerships/international", note: "Authorized cross-border collaboration" },
    ],
    platform: "partner-ecosystem",
  },
];
