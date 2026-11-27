import { leadership } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/leadership", leadership, [{ label: "About Sania", href: "/about" }, { label: "Leadership", href: "/leadership" }]);

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
