import { businessIndia } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/business/india", businessIndia, [{ label: "Business Solutions", href: "/business" }, { label: "Business in India", href: "/business/india" }]);

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
