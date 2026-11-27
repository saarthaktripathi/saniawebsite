import { grievance } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";
import { PrivacyRequestForm } from "@/components/forms/privacy-request-form";

const route = simpleRoute("/grievance", grievance, [{ label: "Grievance", href: "/grievance" }], { legal: true, after: () => (<div className="container-brand pb-16"><h2 className="mb-6 text-h3 font-extrabold">Submit a grievance</h2><PrivacyRequestForm fixedType="GRIEVANCE" /></div>) });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
