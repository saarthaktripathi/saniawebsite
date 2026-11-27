import { platformHub } from "@/content/platforms";
import { simpleRoute } from "@/components/content/simple-route";
import { PlatformGrid } from "@/components/content/grids";

const route = simpleRoute("/platforms", platformHub, [{ label: "Digital Ecosystem", href: "/platforms" }], { before: () => <PlatformGrid /> });

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
