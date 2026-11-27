import { privacyRequests } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";
import { PrivacyRequestForm } from "@/components/forms/privacy-request-form";

const route = simpleRoute("/privacy/requests", privacyRequests, [{ label: "Privacy Policy", href: "/privacy-policy" }, { label: "Data Rights Requests", href: "/privacy/requests" }], { legal: true, after: () => (<div className="container-brand pb-16"><h2 className="mb-6 text-h3 font-extrabold">Submit a data rights request</h2><PrivacyRequestForm /></div>) });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
