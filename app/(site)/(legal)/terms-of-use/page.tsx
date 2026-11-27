import { termsOfUse } from "@/content/legal";
import { simpleRoute } from "@/components/content/simple-route";

const route = simpleRoute("/terms-of-use", termsOfUse, [{ label: "Terms of Use", href: "/terms-of-use" }], { legal: true });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
