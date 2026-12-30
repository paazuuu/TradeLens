import { cache } from "react";

import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { isDemoMode } from "@/server/api";
import { getProduct } from "@/server/data";

import { BuyCheck } from "./_components/buy-check";
import { FxImpact } from "./_components/fx-impact";
import { MarketComparison } from "./_components/market-comparison";
import { OemAnalysis } from "./_components/oem-analysis";
import { PriceForecast } from "./_components/price-forecast";
import { PriceHistoryChart } from "./_components/price-history-chart";
import { ProductHeader } from "./_components/product-header";
import { ProfitSimulator } from "./_components/profit-simulator";
import { Rationale } from "./_components/rationale";
import { ReviewAnalysis } from "./_components/review-analysis";
import { SimilarProducts } from "./_components/similar-products";

interface PageProps {
  params: Promise<{ id: string }>;
}

const loadProduct = cache(getProduct);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const product = await loadProduct((await params).id);
  return { title: product?.detail.name };
}

export default async function Page({ params }: PageProps) {
  const product = await loadProduct((await params).id);
  if (!product) notFound();
  const { detail, history, forecast, oem, similar, reviews } = product;

  return (
    <div className="@container/main flex flex-col gap-3">
      <ProductHeader canRecord={!isDemoMode} detail={detail} />
      <BuyCheck detail={detail} />
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <MarketComparison detail={detail} />
          <FxImpact detail={detail} />
          <Rationale detail={detail} />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <ProfitSimulator detail={detail} key={detail.id} />
          <OemAnalysis analysis={oem} />
        </div>
      </div>
      <PriceHistoryChart history={history} />
      <PriceForecast forecast={forecast} history={history} />
      <ReviewAnalysis analysis={reviews} />
      <SimilarProducts items={similar} />
    </div>
  );
}
