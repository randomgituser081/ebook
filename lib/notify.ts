// Best-effort emails about things happening on the marketplace. A failed notification is
// logged and never breaks the action that caused it.
import { adminEmails } from "@/lib/auth";
import { button, emailLayout, escapeHtml, para, siteUrl } from "@/lib/emailTemplate";
import { formatNaira } from "@/lib/format";
import { isLenhubConfigured, sendEmail } from "@/lib/lenhub";

/** Returns true when the email was handed to Lenhub. */
async function send(recipient: string | null | undefined, subject: string, body: string): Promise<boolean> {
  if (!recipient) return false;
  if (!isLenhubConfigured) {
    console.log(`[notify] (email off) to=${recipient} subject="${subject}"`);
    return false;
  }
  try {
    await sendEmail({ recipient, subject, greetings: "Hello", message: emailLayout(body) });
    return true;
  } catch (error) {
    console.warn(`[notify] "${subject}" to ${recipient} failed:`, (error as Error).message);
    return false;
  }
}

async function toAdmins(subject: string, body: string): Promise<void> {
  await Promise.all(adminEmails().map((email) => send(email, subject, body)));
}

const e = escapeHtml;

export const notify = {
  readerPurchase(to: string, bookTitle: string, bookId: string) {
    return send(
      to,
      `Your ebook: ${bookTitle}`,
      para(`Thank you for your purchase! <strong>${e(bookTitle)}</strong> is now in your library.`) +
        button(`${siteUrl()}/read/${bookId}`, "Start reading") +
        para(
          `Sign in at <a href="${siteUrl()}/library" style="color:#a14f5b">${siteUrl().replace(/^https?:\/\//, "")}/library</a> with this email address any time to keep reading on any phone, tablet or computer.`,
          true,
        ),
    );
  },

  authorSale(to: string, bookTitle: string, earned: number) {
    return send(
      to,
      `You sold a copy of ${bookTitle}`,
      para(`Someone just bought <strong>${e(bookTitle)}</strong>. You earned <strong>${formatNaira(earned)}</strong> from this sale.`) +
        button(`${siteUrl()}/author`, "Open your dashboard"),
    );
  },

  adminAuthorSubmitted(name: string) {
    return toAdmins(
      `New author to review: ${name}`,
      para(`<strong>${e(name)}</strong> has finished signing up as an author and is waiting for an ID check.`) +
        button(`${siteUrl()}/admin/authors?status=pending`, "Review authors"),
    );
  },

  adminBookSubmitted(title: string, author: string) {
    return toAdmins(
      `New book to review: ${title}`,
      para(`<strong>${e(author)}</strong> submitted <strong>${e(title)}</strong> for review.`) +
        button(`${siteUrl()}/admin/books?status=pending`, "Review books"),
    );
  },

  authorDecision(to: string, approved: boolean, note: string) {
    return send(
      to,
      approved ? "You're approved to sell on Maekandex Bookstore" : "About your Maekandex author application",
      (approved
        ? para("Good news: your identity check is complete and your author account is approved. You can now publish books and start earning.")
        : para("We couldn't approve your author account yet.")) +
        (note ? para(`Note from our team: ${e(note)}`) : "") +
        button(`${siteUrl()}/author`, approved ? "Publish your first book" : "Update your details"),
    );
  },

  bookDecision(to: string, title: string, approved: boolean, note: string, slug: string) {
    return send(
      to,
      approved ? `${title} is now on sale` : `Changes needed for ${title}`,
      (approved
        ? para(`<strong>${e(title)}</strong> passed review and is now on sale in the bookstore.`)
        : para(`<strong>${e(title)}</strong> needs a few changes before it can go on sale.`)) +
        (note ? para(`Note from our team: ${e(note)}`) : "") +
        button(approved ? `${siteUrl()}/books/${slug}` : `${siteUrl()}/author/books`, approved ? "See it in the store" : "Edit your book"),
    );
  },

  payoutSent(to: string, amount: number, bank: string, account: string) {
    return send(
      to,
      `${formatNaira(amount)} is on its way to your bank`,
      para(`We've sent <strong>${formatNaira(amount)}</strong> to your ${e(bank)} account ending ${e(account.slice(-4))}.`) +
        para("Transfers usually arrive within minutes.", true) +
        button(`${siteUrl()}/author/payouts`, "See your payouts"),
    );
  },

  payoutFailed(to: string, amount: number, reason: string) {
    return send(
      to,
      "Your payout didn't go through",
      para(`We tried to send you ${formatNaira(amount)} but the transfer failed${reason ? ` (${e(reason)})` : ""}. The money is still in your balance.`) +
        para("Please check your bank details in your dashboard. We'll try again automatically.", true) +
        button(`${siteUrl()}/author/settings`, "Check bank details"),
    );
  },
};
