# Maekandex Bookstore

Next.js app for **bookstore.maekandex.com**, a multi-author ebook marketplace. Authors sign up, verify
their identity, add a bank account, sign the author agreement and sell their books. Readers buy through
Nomba and read in the browser; there are no downloads. Maekandex keeps a commission (20% by default) and
pays authors automatically through Nomba transfers. Email goes through Lenhub and data lives in Postgres.

## Who sees what

Everyone signs in at `/login` with an emailed 6-digit code (no passwords). The header account menu
and the site footer link every person to each dashboard they can open.

| Role | Dashboard | What they do |
| --- | --- | --- |
| Reader | `/library` | Books they own, reading progress, wishlist (`/library/wishlist`), account (`/account`) |
| Author | `/author` | Onboarding (profile → ID → bank → agreement → submit); once approved: books, sales, payouts, settings |
| Admin | `/admin` | Overview, books (review queue), authors (ID check, approve), sales + CSV, payouts, reviews, users |

Admins are the emails in `ADMIN_EMAILS` plus anyone made admin in `/admin/users`. The old shared
`ADMIN_PASSWORD` still works at `/admin/login?password=1` as a break-glass login.

## Public pages

| Path | What |
| --- | --- |
| `/` | Storefront: search, categories, sorting |
| `/books/<slug>` | Book page: free sample, ratings and reviews, author bio, checkout |
| `/authors/<slug>` | Author's public page and their books |
| `/sell` | "Publish with us": how selling works, the 80/20 split, payouts |
| `/read/<bookId>` | The reader (full book for owners, sample for everyone else) |
| `/legal/author-agreement` | The author agreement (**draft, needs a lawyer's review**) |
| `/thank-you` | After payment: confirms with Nomba, then "Start reading" |

`/my-books` (the old "find my purchase" page) redirects to `/library`. Old emailed download links
now open the reader.

## Author lifecycle

1. **Profile:** pen name, legal name, bio and phone.
2. **Identity:** NIN, international passport or national ID card. Front and back are stored in the
   database. An admin checks them by hand at `/admin/authors/<id>`.
3. **Bank:** the account name is looked up from the bank through Nomba and must match the legal name.
4. **Agreement:** the author scrolls through it and signs by typing their legal name. The version, name,
   time, IP and browser are recorded.
5. **Submit**, then the admin approves or rejects with a note, and the author is emailed.

Approved authors upload books. Each book is reviewed by an admin before it goes on sale. A book is on
sale only when it is **published by its owner, approved by Maekandex, and its author is in good
standing**. Suspending an author takes all their books off sale at once. Books that have buyers can't
be deleted, only taken off sale, so buyers keep their copies.

## Money

- When an order is marked paid, the split is fixed on the order: `commission_bps` (default
  `COMMISSION_PERCENT`=20, or a per-author rate set by an admin), `author_share_naira` and
  `platform_share_naira`. Books with no author (Maekandex's own) keep 100%.
- Sales are held for `PAYOUT_HOLD_DAYS` (3) before they can be paid out.
- Payouts go out with Nomba `transfers/bank`. They run every `PAYOUT_INTERVAL_HOURS` (24), when an
  author presses Withdraw, or when an admin presses "Pay" or "Pay all". The minimum is
  `PAYOUT_MIN_NAIRA` (1000).
- Guards against double payment:
  - A per-author database lock.
  - A timeout is recorded as "processing" and re-checked with Nomba, never re-sent.
  - Payouts pause for 24 hours after a bank-account change.
  - Admins can pause an author's payouts.
- **Nothing is sent unless `PAYOUTS_ENABLED=true`.** Until then, earnings simply accumulate.
- Nomba only accepts transfer and bank-lookup calls from whitelisted server IPs. Whitelist the
  production server's IP in the Nomba dashboard before switching payouts on.

## Reading (no downloads)

- PDFs are streamed to the browser in ranges (`/api/read/<id>`) to readers who own the book, and drawn
  with pdf.js onto a canvas, with no text layer and no file to save.
- Each page is watermarked with the reader's email.
- Printing, Ctrl+S/P/C/A and right-click are blocked.
- Progress is saved per reader.
- The reader has themes (light, sepia, dark), zoom, a table of contents and full screen.
- The free sample (about 10%, or a length the author chooses) is cut with pdf-lib when the book is
  saved.

No browser reader can stop a determined person from photographing the screen. The watermark makes
leaks traceable.

## Data (Postgres)

Set `DATABASE_URL`. Tables are created and migrated automatically on start (`lib/db.ts`) inside their
own schema (`DATABASE_SCHEMA`, default `bookstore`). Main tables:

- Catalogue and sales: `books`, `book_files` (PDF, sample, cover), `orders` (sales record with the
  split).
- Accounts: `users`, `sessions`, `login_codes`.
- Authors: `author_profiles`, `author_documents` (ID scans), `payouts`.
- Readers: `reviews`, `reading_progress`, `wishlist`.
- Scheduling: `app_state`.

Everything, files included, is in the database, so backing up Postgres backs up the whole store.

## How a purchase flows

1. A signed-in reader presses Buy. `POST /api/ebook/checkout` creates a Nomba order; the price
   always comes from the database. Signed-out buyers sign in inline first.
2. They pay on Nomba and come back to `/thank-you?ref=…`. That page calls `/api/ebook/verify`, which
   confirms with Nomba, records the sale with its split, emails the reader a "start reading" link and
   emails the author "you made a sale".
3. `POST /api/ebook/webhook` and the background reconciler (`lib/reconciler.ts`) settle payments
   whose buyers never return.

## Run locally

```
copy .env.example .env.local       # DATABASE_URL, ADMIN_EMAILS at least
npm install
npm run dev                        # also copies the pdf.js worker into public/
```

Without Lenhub configured, the sign-in code is shown on screen in development. Without Nomba,
checkout reports "payments not available". `npm run typecheck` runs TypeScript.

## Deploy on Coolify

Same as before (Dockerfile build, port 3000, `bookstore.maekandex.com`). Environment variables:
`DATABASE_URL`, `SITE_URL`, `ADMIN_EMAILS`, the Nomba and Lenhub values, and optionally
`ADMIN_PASSWORD`, `COMMISSION_PERCENT`, `PAYOUT_*` and `PAYOUTS_ENABLED`. See `.env.example`. The
database migration runs on first start.

Nomba webhook: `https://bookstore.maekandex.com/api/ebook/webhook`.

## Security notes

- Sign-in codes are stored hashed. They expire after 10 minutes and allow 5 attempts.
- Sessions are httpOnly cookies that last 30 days. "Sign out everywhere" is under Account.
- Uploads (PDFs, covers, ID scans) are checked by their content, not their file name. ID scans are only
  served to admins.
- Order references embed the book id. Only `MKX-BK-…` references are honoured, because the Nomba
  account is shared with other products.
