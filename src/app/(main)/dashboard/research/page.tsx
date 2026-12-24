import { DEFAULT_MIN_MARGIN, DEFAULT_MIN_SCORE } from "@/lib/research";
import { getOpportunities, getSettings, getUser } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { ResearchWorkspace } from "./_components/research-workspace";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.research.title);

export default async function Page() {
  const [opportunities, user] = await Promise.all([getOpportunities(), getUser()]);
  const categories = [...new Set(opportunities.map((item) => item.category))];
  const thresholds = user ? (await getSettings()).settings : null;

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="research" />
      <ResearchWorkspace
        categories={categories}
        minMargin={thresholds?.minMargin ?? DEFAULT_MIN_MARGIN}
        minScore={thresholds?.minScore ?? DEFAULT_MIN_SCORE}
      />
    </div>
  );
}
