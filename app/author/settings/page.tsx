import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AuthorSettings } from "@/component/author/AuthorSettings";
import { PageTitle } from "@/component/ui";
import { AGREEMENT_SECTIONS, AGREEMENT_TITLE } from "@/lib/agreement";
import { authorPage } from "@/lib/authorPage";
import { toAuthorView } from "@/lib/authorView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile & bank" };

export default async function AuthorSettingsPage() {
  const { viewer, profile } = await authorPage("/author/settings");
  return (
    <div className="dash-in max-w-3xl">
      <PageTitle
        title="Profile & bank"
        text="Your public author page, payout account and agreement."
        action={
          <Link href={`/authors/${profile.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
            View your author page <ExternalLink className="size-4" />
          </Link>
        }
      />
      <AuthorSettings view={toAuthorView(profile, viewer.email)!} sections={AGREEMENT_SECTIONS} agreementTitle={AGREEMENT_TITLE} />
    </div>
  );
}
