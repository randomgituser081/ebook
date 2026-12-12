"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Landmark, ScrollText, UserRound } from "lucide-react";
import { AgreementForm, BankForm, IdentityForm, ProfileForm, StepCard, type AuthorView } from "@/component/author/Steps";

export function AuthorSettings({ view, sections, agreementTitle }: { view: AuthorView; sections: Array<{ heading: string; body: string[] }>; agreementTitle: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(view.agreementSigned ? null : "agreement");
  const [saved, setSaved] = useState("");
  const done = (what: string) => () => {
    setSaved(what);
    setOpen(null);
    router.refresh();
    setTimeout(() => setSaved(""), 2500);
  };
  return (
    <div className="space-y-4">
      {saved && <p className="rounded-2xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{saved} saved.</p>}
      <StepCard n={1} title="Author profile" icon={UserRound} done open={open === "profile"} onOpen={() => setOpen(open === "profile" ? null : "profile")} summary={`${view.penName} · ${view.phone}`}>
        <ProfileForm view={view} onSaved={done("Profile")} submitLabel="Save profile" />
      </StepCard>
      <StepCard n={2} title="Identity" icon={BadgeCheck} done open={open === "identity"} onOpen={() => setOpen(open === "identity" ? null : "identity")} summary={`Verified · ${view.idNumberMasked ?? ""}`}>
        <IdentityForm view={view} onSaved={done("Identity")} />
      </StepCard>
      <StepCard n={3} title="Payout bank account" icon={Landmark} done open={open === "bank"} onOpen={() => setOpen(open === "bank" ? null : "bank")} summary={`${view.accountName} · ${view.bankName} · ${view.accountNumberMasked}`}>
        <BankForm view={view} onSaved={done("Bank account")} submitLabel="Save bank account" />
      </StepCard>
      <StepCard n={4} title="Author agreement" icon={ScrollText} done={view.agreementSigned} open={open === "agreement"} onOpen={() => setOpen(open === "agreement" ? null : "agreement")} summary={view.agreementSigned ? "Signed" : "A new version needs your signature"}>
        <AgreementForm view={view} sections={sections} title={agreementTitle} onSaved={done("Signature")} />
      </StepCard>
    </div>
  );
}
