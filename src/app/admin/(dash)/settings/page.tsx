import { getSettings } from "@/lib/settings";
import { PageTitle } from "@/components/admin/PageTitle";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const metadata = { title: "Site settings" };

export default async function SettingsPage() {
  const settings = await getSettings();
  return (
    <>
      <PageTitle title="Site settings">Change the text and contact details shown on your website. No code needed.</PageTitle>
      <SettingsForm settings={settings} />
    </>
  );
}
