import { privacyWorkforce } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/privacy/workforce", privacyWorkforce, [{ label: "Privacy Policy", href: "/privacy-policy" }, { label: "Workforce Privacy", href: "/privacy/workforce" }], { legal: true });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
