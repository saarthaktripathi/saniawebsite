import { business } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";
import { VerticalGrid } from "@/components/content/grids";

const route = simpleRoute("/business", business, [{ label: "Business Solutions", href: "/business" }], { after: () => <VerticalGrid title="Services for employers" only={["talent-solutions", "one-day-hiring", "payroll-solutions", "global-placements"]} /> });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
