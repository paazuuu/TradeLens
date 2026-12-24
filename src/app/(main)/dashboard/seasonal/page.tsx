import { getSeasonal } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { SeasonalList } from "./_components/seasonal-list";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.seasonal.title);

export default async function Page() {
  const items = await getSeasonal();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="seasonal" />
      <SeasonalList items={items} />
    </div>
  );
}
