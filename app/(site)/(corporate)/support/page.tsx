import { support } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/support", support, [{ label: "Contact", href: "/contact" }, { label: "Customer Support", href: "/support" }]);

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
