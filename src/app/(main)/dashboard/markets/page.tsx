import { getMarkets } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { KeywordGaps } from "./_components/keyword-gaps";
import { MarketComparisonTable } from "./_components/market-comparison-table";
import { MarketOverview } from "./_components/market-overview";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.markets.title);

export default async function Page() {
  const { markets, keywords } = await getMarkets();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="markets" />
      <MarketOverview exchangeRate={markets.exchangeRate} overview={markets.overview} />
      <MarketComparisonTable rows={markets.comparison} />
      <KeywordGaps gaps={keywords} />
    </div>
  );
}
