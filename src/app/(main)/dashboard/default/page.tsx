import { getDashboard } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { CrossBorderKpis } from "./_components/crossborder-kpis";
import { DashboardTopLists } from "./_components/dashboard-top-lists";
import { TopOpportunities } from "./_components/top-opportunities";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.dashboard.title);

export default async function Page() {
  const dashboard = await getDashboard();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="dashboard" />
      <CrossBorderKpis kpis={dashboard.kpis} />
      <TopOpportunities items={dashboard.topOpportunities} />
      <DashboardTopLists
        demand={dashboard.topDemand}
        margin={dashboard.topMargin}
        priceGap={dashboard.topPriceGap}
        seasonal={dashboard.topSeasonal}
      />
    </div>
  );
}
