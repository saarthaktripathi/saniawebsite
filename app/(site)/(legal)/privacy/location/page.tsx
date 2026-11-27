import { privacyLocation } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/privacy/location", privacyLocation, [{ label: "Privacy Policy", href: "/privacy-policy" }, { label: "Location Privacy", href: "/privacy/location" }], { legal: true });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
