import { getOpportunities } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { OpportunityRanking } from "./_components/opportunity-ranking";
import { OpportunitySummary } from "./_components/opportunity-summary";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.opportunities.title);

export default async function Page() {
  const opportunities = await getOpportunities();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="opportunities" />
      <OpportunitySummary data={opportunities} />
      <OpportunityRanking data={opportunities} title="ranking" />
    </div>
  );
}
