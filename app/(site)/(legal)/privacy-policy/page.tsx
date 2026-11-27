import { privacyPolicy } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/privacy-policy", privacyPolicy, [{ label: "Privacy Policy", href: "/privacy-policy" }], { legal: true });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
