import { businessInternational } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/business/international", businessInternational, [{ label: "Business Solutions", href: "/business" }, { label: "International Business", href: "/business/international" }]);

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
