# Deployment

Deploy to Vercel or another Node.js host. Configure environment variables in the host's secure settings. Use a managed PostgreSQL database and a production connection string. Generate the Prisma client during build (the `build` script does this). Apply the schema with `npx prisma db push` for the initial starter deployment, or adopt checked-in Prisma migrations before a production release. Verify the public storefront, order creation, Friday capacity enforcement, admin login, and WhatsApp handoff after deployment.
