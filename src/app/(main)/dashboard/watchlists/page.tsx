import { isDemoMode } from "@/server/api";
import { getOpportunities, getUser, getWatchlist } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { SignInPrompt } from "../_components/sign-in-prompt";
import { WatchlistManager } from "./_components/watchlist-manager";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.watchlists.title);

export default function Page() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="watchlists" />
      <Content />
    </div>
  );
}

async function Content() {
  if (!isDemoMode && !(await getUser())) return <SignInPrompt />;
  const [items, opportunities] = await Promise.all([getWatchlist(), getOpportunities()]);
  const products = opportunities.map(({ id, name }) => ({ id, name }));

  return <WatchlistManager items={items} products={products} />;
}
