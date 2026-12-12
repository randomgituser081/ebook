// The publishing agreement and copyright indemnity every author signs before selling.
// DRAFT — to be reviewed by a lawyer before launch. Changing the text means bumping the
// version: authors who signed an older version are asked to sign again.

export const AGREEMENT_VERSION = "2026-12-draft-1";

export const AGREEMENT_TITLE = "Author Publishing Agreement & Copyright Indemnity";

export const AGREEMENT_SECTIONS: Array<{ heading: string; body: string[] }> = [
  {
    heading: "1. Who this agreement is between",
    body: [
      "This agreement is between Maekandex Communications Limited (“Maekandex”, “we”), which runs Maekandex Bookstore, and you, the person signing below (“the Author”, “you”). By signing, you confirm that the identity documents and bank details you have given us are your own and are accurate.",
    ],
  },
  {
    heading: "2. What you give us permission to do",
    body: [
      "You give Maekandex a non-exclusive, worldwide licence to host, display, promote and sell digital access to the books you upload, and to show free samples, the cover, the title, the description and your author name for marketing.",
      "You keep the copyright in your work. You may sell it elsewhere. You can take a book off sale at any time from your dashboard; readers who have already bought it keep access to it.",
    ],
  },
  {
    heading: "3. Your promises about your work",
    body: [
      "For every book you upload, you promise that: (a) you wrote it or you own, or have written permission to use, all rights needed to sell it, including the text, images, quotations and cover; (b) it does not copy or infringe anyone else’s copyright, trademark or other rights; (c) it is not defamatory, obscene, hateful or illegal under Nigerian law; and (d) the information you give about it (title, author, description) is true.",
    ],
  },
  {
    heading: "4. Indemnity — you are responsible for copyright claims",
    body: [
      "You agree to indemnify and hold harmless Maekandex, its directors, staff and partners from and against any claim, demand, loss, damage, fine, cost or expense (including reasonable legal fees) that arises from: any claim that a book you uploaded infringes someone else’s copyright or other rights; any breach of the promises in section 3; or any content in your books.",
      "If such a claim is made, we may remove the book straight away, hold any money due to you for that book while the claim is resolved, and recover from your earnings any amount we have to pay because of it. We will tell you about the claim and give you a fair chance to respond.",
    ],
  },
  {
    heading: "5. Money",
    body: [
      "Readers pay Maekandex. For each sale, Maekandex keeps a commission of 20% of the price paid (or another rate agreed with you in writing and shown on your dashboard), and the rest is your earnings.",
      "Earnings become available for payout after a short holding period that protects against payment reversals. Maekandex pays available earnings automatically to the bank account in your name that you registered, and you can also request a payout from your dashboard once you reach the minimum amount. Bank transfer charges are covered by Maekandex.",
      "You are responsible for any tax on your earnings. If a payment is reversed or refunded, the matching earnings are deducted.",
    ],
  },
  {
    heading: "6. Review and removal",
    body: [
      "Maekandex reviews authors and books before they go on sale and may decline or remove any book or account, for example after a copyright complaint, a breach of this agreement, or false identity information.",
    ],
  },
  {
    heading: "7. Protecting your book",
    body: [
      "Books are read inside the Maekandex reader and are not offered as downloads. We take reasonable steps against copying, but no system can stop every determined person, and Maekandex is not liable for copying done by others.",
    ],
  },
  {
    heading: "8. General",
    body: [
      "We may update this agreement; if we do, we will ask you to accept the new version before you can upload or update books. This agreement is governed by the laws of the Federal Republic of Nigeria.",
      "By typing your full legal name and ticking the box, you sign this agreement electronically, and you agree that this electronic signature is as binding as a handwritten one.",
    ],
  },
];
