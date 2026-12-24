import { getAnalytics } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { AnalyticsCharts } from "./_components/analytics-charts";
import { BrandAnalysis } from "./_components/brand-analysis";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.analytics.title);

export default async function Page() {
  const { analytics, brands } = await getAnalytics();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="analytics" />
      <AnalyticsCharts analytics={analytics} />
      <BrandAnalysis brands={brands} />
    </div>
  );
}
