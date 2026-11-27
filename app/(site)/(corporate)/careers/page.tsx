import { careers } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/careers", careers, [{ label: "Careers", href: "/careers" }]);

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
