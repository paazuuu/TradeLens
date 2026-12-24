import { isDemoMode } from "@/server/api";
import { getAlerts, getUser } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { SignInPrompt } from "../_components/sign-in-prompt";
import { AlertList } from "./_components/alert-list";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.alerts.title);

export default function Page() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="alerts" />
      <Content />
    </div>
  );
}

async function Content() {
  if (!isDemoMode && !(await getUser())) return <SignInPrompt />;

  return <AlertList alerts={await getAlerts()} canMarkRead={!isDemoMode} />;
}
