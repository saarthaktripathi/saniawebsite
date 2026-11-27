import { verticalsHub } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";
import { VerticalGrid } from "@/components/content/grids";

const route = simpleRoute("/verticals", verticalsHub, [{ label: "Verticals", href: "/verticals" }], { after: () => <VerticalGrid /> });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
