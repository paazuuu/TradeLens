import { formatDate } from "@/lib/format";
import { isDemoMode } from "@/server/api";
import { getOpportunities, getTrades, getUser } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { SignInPrompt } from "../_components/sign-in-prompt";
import { TradeManager } from "./_components/trade-manager";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.trades.title);

interface PageProps {
  /** product: 商品詳細の「仕入れを記録」から来たときの商品。 */
  searchParams: Promise<{ product?: string | string[] }>;
}

export default async function Page({ searchParams }: PageProps) {
  const { product } = await searchParams;
  return (
    <div className="@container/main flex flex-col gap-3">
      <PageHeader section="trades" />
      <Content productId={typeof product === "string" ? product : undefined} />
    </div>
  );
}

async function Content({ productId }: { productId?: string }) {
  if (!isDemoMode && !(await getUser())) return <SignInPrompt />;
  const [report, opportunities] = await Promise.all([getTrades(), getOpportunities()]);
  const products = opportunities.map(({ id, name, bestDirection }) => ({ id, name, bestDirection }));

  return (
    <TradeManager
      canRecord={!isDemoMode}
      initialProductId={products.some((product) => product.id === productId) ? productId : undefined}
      products={products}
      report={report}
      today={formatDate(new Date().toISOString())}
    />
  );
}
