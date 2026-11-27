import { privacyPartners } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/privacy/partners", privacyPartners, [{ label: "Privacy Policy", href: "/privacy-policy" }, { label: "Partner Privacy", href: "/privacy/partners" }], { legal: true });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
