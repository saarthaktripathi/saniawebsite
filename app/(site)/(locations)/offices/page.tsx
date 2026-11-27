import { officesIntro } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";
import { OfficeList } from "@/components/locations/office-views";
import { getOffices } from "@/lib/public-data";

const route = simpleRoute("/offices", officesIntro, [{ label: "Verified Offices", href: "/offices" }], {
  before: async () => (
    <OfficeList
      offices={await getOffices("corporate")}
      base="/offices"
      emptyTitle="No offices have been verified for publication yet"
      emptyBody="Sania lists an office only after its address, staffing and contact details have been verified. Please use the contact page in the meantime."
    />
  ),
});

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
