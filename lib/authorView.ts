// Builds the author's own view of their profile for client components — ID and account
// numbers are masked, ID documents never leave the server.
import type { AuthorView } from "@/component/author/Steps";
import { AGREEMENT_VERSION } from "@/lib/agreement";
import { identityLocked, onboardingSteps, type AuthorProfile } from "@/lib/authors";

const mask = (value: string | null, keep = 4) => (value ? `${"•".repeat(Math.max(0, value.length - keep))}${value.slice(-keep)}` : null);

export function toAuthorView(p: AuthorProfile | null, email: string): AuthorView | null {
  if (!p) return null;
  return {
    penName: p.penName,
    legalName: p.legalName,
    bio: p.bio,
    phone: p.phone,
    email,
    status: p.status,
    reviewNote: p.reviewNote,
    idType: p.idType,
    idNumberMasked: mask(p.idNumber),
    idUploadedAt: p.idUploadedAt,
    identityLocked: identityLocked(p),
    bankName: p.bankName,
    accountNumberMasked: mask(p.accountNumber),
    accountName: p.accountName,
    agreementSigned: p.agreementVersion === AGREEMENT_VERSION,
    agreementAt: p.agreementAt,
    steps: onboardingSteps(p),
  };
}
