// Background work, every 30 seconds:
//  - confirms payments even if the buyer never comes back from Nomba (see reconcilePendingOrders);
//  - re-checks author payouts that are still on their way;
//  - runs the scheduled author payouts (at most once per PAYOUT_INTERVAL_HOURS, across all servers).
import { reconcilePendingOrders } from "@/lib/ebookOrders";
import { isNombaServerConfigured } from "@/lib/nomba";
import { checkProcessingPayouts, payoutsEnabled, runScheduledPayouts } from "@/lib/payouts";

const g = globalThis as typeof globalThis & { __mkxReconciler?: ReturnType<typeof setInterval> };

export function startReconciler(): void {
  if (g.__mkxReconciler) return; // only one timer, even if this module is loaded twice

  if (!isNombaServerConfigured) {
    console.warn("[background] not started — it needs the Nomba credentials");
    return;
  }

  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const { settled } = await reconcilePendingOrders();
      if (settled) console.log(`[reconcile] confirmed ${settled} payment(s) the buyer never came back for`);
      if (payoutsEnabled()) {
        await checkProcessingPayouts();
        await runScheduledPayouts();
      }
    } catch (error) {
      console.warn("[background] pass failed:", (error as Error).message);
    } finally {
      running = false;
    }
  };

  g.__mkxReconciler = setInterval(tick, 30_000);
  g.__mkxReconciler.unref?.();
  console.log(`[background] watching payments every 30s; author payouts ${payoutsEnabled() ? "ON" : "off (PAYOUTS_ENABLED)"}`);
}
