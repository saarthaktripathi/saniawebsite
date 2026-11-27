import { privacyStudents } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/privacy/students", privacyStudents, [{ label: "Privacy Policy", href: "/privacy-policy" }, { label: "Student Privacy", href: "/privacy/students" }], { legal: true });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
