import { isDemoMode } from "@/server/api";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { ColumnGuide } from "./_components/column-guide";
import { CsvImporter } from "./_components/csv-importer";
import { DemoImportNotice } from "./_components/demo-import-notice";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.import.title);

export default function Page() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="import" />
      {isDemoMode ? <DemoImportNotice /> : <CsvImporter />}
      <ColumnGuide />
    </div>
  );
}
