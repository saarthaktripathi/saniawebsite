import { jobMitraLocationsIntro } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";
import { OfficeList } from "@/components/locations/office-views";
import { getOffices } from "@/lib/public-data";

const route = simpleRoute(
  "/job-mitra/locations",
  jobMitraLocationsIntro,
  [
    { label: "Sania Job Mitra", href: "/verticals/job-mitra" },
    { label: "Job Mitra Hubs", href: "/job-mitra/locations" },
  ],
  {
    before: async () => (
      <OfficeList
        offices={await getOffices("hub")}
        base="/job-mitra/locations"
        emptyTitle="No Job Mitra hubs are authorized and active yet"
        emptyBody="The Job Mitra franchise network is in development. Hubs appear here only once they are authorized, active and independently verified. They are partner-operated, not Sania corporate offices."
      />
    ),
  },
);

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
