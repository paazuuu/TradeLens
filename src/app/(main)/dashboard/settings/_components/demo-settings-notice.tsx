"use client";

import { FlaskConical } from "lucide-react";

import { useI18n } from "@/lib/i18n/use-i18n";

import { StateMessage } from "../../_components/state-message";

export function DemoSettingsNotice() {
  const { m } = useI18n();

  return (
    <StateMessage
      description={m.settings.unavailableInDemoDescription}
      icon={FlaskConical}
      title={m.settings.unavailableInDemo}
    />
  );
}
