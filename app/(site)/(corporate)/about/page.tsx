import { about } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/about", about, [{ label: "About Sania", href: "/about" }]);

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
