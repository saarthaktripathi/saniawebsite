import { finder } from "@/content/corporate";
import { simpleRoute } from "@/components/content/simple-route";
import { SolutionFinder } from "@/components/search/solution-finder";

const route = simpleRoute("/find-your-sania-solution", finder, [{ label: "Find Your Sania Solution", href: "/find-your-sania-solution" }], {
  before: () => (
    <div className="container-brand pt-10">
      <SolutionFinder />
    </div>
  ),
});

export const revalidate = 300;
export const generateMetadata = route.generateMetadata;
export default route.Page;
