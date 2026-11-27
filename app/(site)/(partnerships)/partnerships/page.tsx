import { partnershipHub } from "@/content/partnerships";
import { simpleRoute } from "@/components/content/simple-route";
import { PartnerGrid } from "@/components/content/grids";

const route = simpleRoute("/partnerships", partnershipHub, [{ label: "Partnerships", href: "/partnerships" }], { before: () => <PartnerGrid /> });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
