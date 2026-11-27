import { privacyCookies } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/privacy/cookies", privacyCookies, [{ label: "Privacy Policy", href: "/privacy-policy" }, { label: "Cookies and Tracking", href: "/privacy/cookies" }], { legal: true });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
