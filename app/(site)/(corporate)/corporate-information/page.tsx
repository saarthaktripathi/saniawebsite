import { corporateInformation } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/corporate-information", corporateInformation, [{ label: "About Sania", href: "/about" }, { label: "Corporate Information", href: "/corporate-information" }]);

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
