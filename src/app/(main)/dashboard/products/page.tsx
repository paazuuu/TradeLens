import { getOpportunities } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { OpportunityRanking } from "../opportunities/_components/opportunity-ranking";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.products.title);

export default async function Page() {
  const opportunities = await getOpportunities();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="products" />
      <OpportunityRanking data={opportunities} title="products" />
    </div>
  );
}
