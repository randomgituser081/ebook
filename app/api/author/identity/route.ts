import { documentType, fail, isResponse, ok, requireAuthor } from "@/lib/api";
import { identityLocked, saveIdentity, type IdType } from "@/lib/authors";

export const runtime = "nodejs";

const MAX_BYTES = 8 * 1024 * 1024;
const NUMBER_RULES: Record<IdType, { pattern: RegExp; message: string }> = {
  nin: { pattern: /^\d{11}$/, message: "A NIN is 11 digits." },
  passport: { pattern: /^[A-Z]\d{8}$/, message: "A Nigerian passport number looks like A12345678." },
  national_id: { pattern: /^[A-Z0-9]{6,20}$/, message: "Enter the number printed on the card." },
};

async function readFile(form: FormData, key: string): Promise<{ data: Buffer; type: string } | null | "invalid"> {
  const file = form.get(key);
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_BYTES) return "invalid";
  const data = Buffer.from(await file.arrayBuffer());
  const type = documentType(data);
  return type ? { data, type } : "invalid";
}

// Step 2: upload an international passport, NIN slip or national ID card (checked by hand by an admin).
export async function POST(req: Request) {
  const auth = await requireAuthor();
  if (isResponse(auth)) return auth;
  if (identityLocked(auth.profile)) return fail("Your identity is already verified. Contact Maekandex to change it.", 403);

  const form = await req.formData().catch(() => null);
  if (!form) return fail("Invalid form.");
  const idType = String(form.get("idType") ?? "") as IdType;
  if (!(idType in NUMBER_RULES)) return fail("Choose the type of ID.");
  const idNumber = String(form.get("idNumber") ?? "").toUpperCase().replace(/\s/g, "");
  if (!NUMBER_RULES[idType].pattern.test(idNumber)) return fail(NUMBER_RULES[idType].message);

  const front = await readFile(form, "front");
  const back = await readFile(form, "back");
  if (front === null) return fail("Upload a clear photo or scan of your ID.");
  if (front === "invalid" || back === "invalid") return fail("ID files must be JPG, PNG, WEBP or PDF, up to 8 MB each.");

  await saveIdentity(auth.viewer.id, { idType, idNumber, front, back });
  return ok();
}
