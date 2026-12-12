import { isResponse, ok, requireViewer } from "@/lib/api";
import { isNombaServerConfigured, listBanks } from "@/lib/nomba";

export const runtime = "nodejs";

// Used only when Nomba isn't connected (local development), so the form still works.
const FALLBACK = [
  ["044", "Access Bank"], ["023", "Citibank"], ["050", "Ecobank"], ["070", "Fidelity Bank"], ["011", "First Bank"],
  ["214", "FCMB"], ["058", "GTBank"], ["030", "Heritage Bank"], ["301", "Jaiz Bank"], ["082", "Keystone Bank"],
  ["50211", "Kuda"], ["100004", "OPay"], ["100033", "PalmPay"],
  ["076", "Polaris Bank"], ["101", "Providus Bank"], ["221", "Stanbic IBTC"], ["068", "Standard Chartered"],
  ["232", "Sterling Bank"], ["032", "Union Bank"], ["033", "UBA"], ["215", "Unity Bank"], ["035", "Wema Bank"],
  ["057", "Zenith Bank"], ["50515", "Moniepoint"],
].map(([code, name]) => ({ code, name }));

export async function GET() {
  const viewer = await requireViewer();
  if (isResponse(viewer)) return viewer;
  if (!isNombaServerConfigured) return ok({ banks: FALLBACK, live: false });
  try {
    return ok({ banks: await listBanks(), live: true });
  } catch (error) {
    console.warn("[banks] list failed:", (error as Error).message);
    return ok({ banks: FALLBACK, live: false });
  }
}
