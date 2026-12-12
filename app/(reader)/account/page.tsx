import { PageTitle } from "@/component/ui";
import { viewerOrLogin } from "@/lib/guards";
import { AccountForm } from "@/app/(reader)/account/AccountForm";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const viewer = await viewerOrLogin("/account");
  return (
    <div className="dash-in max-w-2xl">
      <PageTitle title="Account" text="Your details and sign-in." />
      <AccountForm name={viewer.name} phone={viewer.phone} email={viewer.email} />
    </div>
  );
}
