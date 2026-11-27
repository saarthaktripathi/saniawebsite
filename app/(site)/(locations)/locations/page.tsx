import { locationsIntro } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";
import { CitySearch } from "@/components/locations/city-search";
import { getVerifiedCities } from "@/lib/public-data";

const route = simpleRoute("/locations", locationsIntro, [{ label: "Find by City", href: "/locations" }], {
  before: async () => {
    const cities = await getVerifiedCities();
    return (
      <div className="container-brand pt-10">
        <CitySearch
          cities={cities.map((c) => ({
            slug: c.slug,
            city: c.city,
            state: c.state,
            latitude: c.latitude,
            longitude: c.longitude,
            verticalCount: c.verticals.filter((v) => v.availability !== "UNAVAILABLE").length,
          }))}
        />
      </div>
    );
  },
});

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
