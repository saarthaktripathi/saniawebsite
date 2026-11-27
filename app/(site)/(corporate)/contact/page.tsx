import { contact } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";
import { CorporateContacts, FormsGrid } from "@/components/content/grids";

const route = simpleRoute("/contact", contact, [{ label: "Contact", href: "/contact" }], { after: async () => (<><FormsGrid /><CorporateContacts /></>) });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
