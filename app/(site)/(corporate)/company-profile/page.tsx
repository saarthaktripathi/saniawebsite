import { companyProfile } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/company-profile", companyProfile, [{ label: "About Sania", href: "/about" }, { label: "Company Profile", href: "/company-profile" }]);

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
