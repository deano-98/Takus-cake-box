# Architecture

The storefront is rendered with Next.js App Router. The cake catalogue is a server-owned module in `lib/products.ts`; interactive cards add items to a lightweight client-side basket in `components/store.tsx`. The basket persists in localStorage and is only a convenience for the customer — it is not trusted for prices or capacity.

The order form submits cake IDs and quantities to `POST /api/orders`. The API validates the payload with Zod, looks up each cake in the server catalogue, calculates totals, validates the Friday date, and writes the order plus line items to PostgreSQL through Prisma. A serializable transaction aggregates active order quantities for the selected Friday and rejects an order that would exceed the 20-cake cap.

After the database write, the API returns an order reference and a prefilled WhatsApp URL. Optional email is sent server-side through Resend when credentials are configured. No payment gateway is included.
