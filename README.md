# The Cake Studio — Next.js 16

A responsive boutique-bakery storefront and order-request application. The customer journey is intentionally simple: full-screen home → five-cake menu → reusable cake detail → basket and order request. The existing PostgreSQL/Prisma order workflow, WhatsApp handoff, Friday-only delivery, $5 fee, Cash/EcoCash payment preferences and shared 20-cake Friday capacity rule are retained.

## Stack

- Next.js 16 App Router, React 19, TypeScript (strict)
- Tailwind CSS v4 (global design system in `app/globals.css`)
- PostgreSQL + Prisma 6
- Zod server validation
- localStorage-backed basket context
- bcrypt password verification and signed HTTP-only admin session
- WhatsApp click-to-chat; optional Resend email confirmation

## Run locally

Requirements: Node.js 20.9+ and a PostgreSQL database.

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run dev
```

Open `http://localhost:3000`. The app's core catalogue is in `lib/products.ts`; edit cake names, descriptions, prices, serving sizes and image URLs there. Keep cake IDs stable because order records store a product ID and a historical name/price snapshot.

## Environment variables

| Variable                     | Purpose                                                                    |
| ---------------------------- | -------------------------------------------------------------------------- |
| `DATABASE_URL`               | PostgreSQL connection string used by Prisma                                |
| `ADMIN_EMAIL`                | Administrator login email                                                  |
| `ADMIN_PASSWORD_HASH`        | bcrypt hash of the administrator password; never plain text                |
| `AUTH_SECRET`                | Random secret used to sign the 12-hour admin session cookie                |
| `NEXT_PUBLIC_WHATSAPP_PHONE` | Business WhatsApp number in international digits only, e.g. `2637XXXXXXXX` |
| `RESEND_API_KEY`             | Optional Resend API key for confirmation emails                            |
| `ORDER_FROM_EMAIL`           | Verified sender identity for Resend                                        |
| `NEXT_PUBLIC_BUSINESS_NAME`  | Public business name setting                                               |
| `NEXT_PUBLIC_CURRENCY`       | Currency label (catalogue currently uses USD formatting)                   |
| `NEXT_PUBLIC_SITE_URL`       | Canonical site URL for metadata and sitemap                                |

Do not commit `.env`, credentials, password hashes or production secrets. `.gitignore` excludes local environment files.

## Administrator setup

### 1. Generate a bcrypt password hash

Install dependencies, then run this from the project directory (replace the prompt value with your chosen password; do not commit it):

```bash
node -e "const bcrypt=require('bcryptjs'); const readline=require('node:readline/promises'); (async()=>{const rl=readline.createInterface({input:process.stdin,output:process.stdout}); const password=await rl.question('Admin password: '); console.log(await bcrypt.hash(password,12)); rl.close();})();"
```

Copy the resulting hash into `ADMIN_PASSWORD_HASH` in `.env`, escaping each `$` in the hash as `\$` so Next.js does not expand it as an environment-variable reference. In hosting dashboards such as Vercel, enter the hash with its normal, unescaped `$` characters. Set `ADMIN_EMAIL` to the exact email you will use at `/admin`.

### 2. Generate the session secret

```bash
openssl rand -base64 48
```

Copy the output into `AUTH_SECRET`. Use a new, unique value in production.

### 3. Sign in and reset credentials

Visit `/admin`, enter `ADMIN_EMAIL` and the password used to create the bcrypt hash. To reset access, generate a new bcrypt hash and replace `ADMIN_PASSWORD_HASH`; rotate `AUTH_SECRET` as well to invalidate existing sessions. Restart/redeploy the application after changing environment variables.

A valid bcrypt hash format only confirms that the value looks like a bcrypt hash; it does not confirm that it was made from the password you entered. If password comparison fails, generate a new hash from the exact password you intend to use, update `ADMIN_PASSWORD_HASH` in the active environment, and restart/redeploy.

### 4. Vercel production configuration

In Vercel, open the project → **Settings → Environment Variables**. Add `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `AUTH_SECRET`, and `NEXT_PUBLIC_WHATSAPP_PHONE`. Add the optional Resend variables if email confirmation is required. Set `NEXT_PUBLIC_SITE_URL` to the real deployed domain. Apply variables to the intended Production/Preview/Development environments, save, then redeploy. Never prefix admin secrets with `NEXT_PUBLIC_`.

The login endpoint applies a small per-instance attempt throttle. For a multi-instance or high-traffic production deployment, add an edge/WAF rate limit at the hosting layer as well.

## Ordering and capacity rules

- Friday is the only valid delivery day. The date control starts at the next eligible Friday (today is included when today is Friday) and advances in seven-day steps. The API independently checks weekday and Harare-local past dates.
- The business-wide maximum is 20 individual cakes per delivery Friday across every customer. The order API recalculates item prices from the server catalogue and checks aggregate booked quantities inside a serializable Prisma transaction before creating the order. A serialization conflict is returned as a retryable conflict instead of accepting an oversold order.
- Cancelled orders release capacity; all other order statuses consume it. Re-activating a cancelled order is also checked transactionally against the Friday cap.
- Delivery is a flat `$5`, added server-side. Payment preferences are Cash and EcoCash; no payment gateway or card processing exists.
- Basket state is saved in localStorage and survives navigation. The UI caps the basket at 20 cakes, but the API/database transaction is authoritative.
- Orders are persisted before the WhatsApp handoff. The success screen reports when WhatsApp has not yet been configured.

## Images and product content

The archive did not contain standalone cake photography. The starter catalogue's existing cake-image URLs have therefore been retained as relevant temporary cake imagery rather than inventing new product photos. Replace the `image` URL for each cake in `lib/products.ts` with the business's approved product photography before launch. The reference screenshots are design references, not usable cake product images. The cake detail page is reusable for all five flavours; at present the source catalogue provides one image per cake, so add approved alternate images to the catalogue before enabling a multi-photo gallery.

## Routes

- `/` — full-viewport photographic hero, no homepage scroll sections
- `/menu` — five-flavour editorial menu
- `/menu/[slug]` — reusable cake detail and quantity/add-to-basket interaction
- `/order` — basket, customer information, Friday date, payment preference and order request
- `/admin` — protected order dashboard and upcoming Friday capacity overview

## Database

`prisma/schema.prisma` contains `Order` and `OrderItem` relational models plus payment and status enums. Run `npx prisma generate` after schema changes and `npx prisma db push` to sync a development database. For production schema changes, prefer reviewed Prisma migrations over an unreviewed push. Historical order items snapshot cake name, unit price, quantity and line total.

## Quality checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Database-backed order submission, login, WhatsApp handoff and admin capacity queries require configured environment variables and a reachable PostgreSQL database. They cannot be fully integration-tested without those credentials. The visual layouts should be checked at 375, 390, 768, 1024, 1440 and 1920 CSS pixels before launch.
