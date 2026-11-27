import { privacyCandidates } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/privacy/candidates", privacyCandidates, [{ label: "Privacy Policy", href: "/privacy-policy" }, { label: "Candidate Privacy", href: "/privacy/candidates" }], { legal: true });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
