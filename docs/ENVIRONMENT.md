# Environment variables

| Variable                     | Required      | Purpose                                                        |
| ---------------------------- | ------------- | -------------------------------------------------------------- |
| `DATABASE_URL`               | Yes           | PostgreSQL connection string used by Prisma                    |
| `ADMIN_EMAIL`                | Yes for admin | Administrator login email                                      |
| `ADMIN_PASSWORD_HASH`        | Yes for admin | bcrypt password hash; never plain text                         |
| `AUTH_SECRET`                | Yes for admin | Random HMAC signing secret for HTTP-only admin session cookies |
| `NEXT_PUBLIC_WHATSAPP_PHONE` | Before launch | Business WhatsApp number in international digits               |
| `RESEND_API_KEY`             | Optional      | Resend API key for email confirmations                         |
| `ORDER_FROM_EMAIL`           | Optional      | Verified sender identity used by Resend                        |
| `NEXT_PUBLIC_BUSINESS_NAME`  | Optional      | Public business display setting                                |
| `NEXT_PUBLIC_CURRENCY`       | Optional      | Currency label; current catalogue uses USD formatting          |
| `NEXT_PUBLIC_SITE_URL`       | Production    | Canonical public site URL                                      |

Copy `.env.example` to `.env`. Generate a bcrypt hash for the administrator password and a random secret with `openssl rand -base64 48`. In `.env`, escape each `$` in the bcrypt hash as `\$` to prevent Next.js from expanding it; enter the normal unescaped hash in hosting dashboards. A syntactically valid bcrypt hash can still belong to a different password, so regenerate it from the exact password if comparison fails. Never commit real secrets. See the root README for the full admin setup and Vercel instructions.
