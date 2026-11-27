import { privacyChoices } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";
import { PreferencesForm } from "@/components/forms/preferences-form";

const route = simpleRoute("/privacy/choices", privacyChoices, [{ label: "Privacy Policy", href: "/privacy-policy" }, { label: "Communication Preferences", href: "/privacy/choices" }], { legal: true, before: () => (<div className="container-brand pt-10"><PreferencesForm /></div>) });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
