import { isDemoMode } from "@/server/api";
import { getSettings, getUser } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { PageHeader } from "../_components/page-header";
import { SignInPrompt } from "../_components/sign-in-prompt";
import { DemoSettingsNotice } from "./_components/demo-settings-notice";
import { SettingsForm } from "./_components/settings-form";

export const generateMetadata = () => pageMetadata((m) => m.pageHeaders.settings.title);

export default function Page() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <PageHeader section="settings" />
      <Content />
    </div>
  );
}

async function Content() {
  if (isDemoMode) return <DemoSettingsNotice />;
  if (!(await getUser())) return <SignInPrompt />;

  return <SettingsForm view={await getSettings()} />;
}
