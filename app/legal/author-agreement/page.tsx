import type { Metadata } from "next";
import Link from "next/link";
import { AGREEMENT_SECTIONS, AGREEMENT_TITLE, AGREEMENT_VERSION } from "@/lib/agreement";

export const metadata: Metadata = { title: "Author agreement" };

export default function AgreementPage() {
  return (
    <main className="min-h-screen bg-[color:var(--surface)] px-5 py-16">
      <article className="mx-auto max-w-3xl rounded-[2rem] bg-white p-8 ring-1 ring-black/5 sm:p-12">
        <Link href="/sell" className="text-sm font-semibold text-brand hover:underline">← Publish with Maekandex</Link>
        <h1 className="mt-6 text-3xl font-black text-heading-deep sm:text-4xl">{AGREEMENT_TITLE}</h1>
        <p className="mt-2 text-sm text-gray-500">Version {AGREEMENT_VERSION} · <span className="font-semibold text-amber-700">Draft, subject to legal review</span></p>
        {AGREEMENT_SECTIONS.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-lg font-bold text-heading-deep">{s.heading}</h2>
            {s.body.map((p, i) => (
              <p key={i} className="mt-3 leading-relaxed text-gray-700">{p}</p>
            ))}
          </section>
        ))}
      </article>
    </main>
  );
}
