
const { loadEnvConfig } = require("@next/env");
const bcrypt = require("bcryptjs");

// Load environment variables from the project directory.
loadEnvConfig(process.cwd());

async function main() {
  const readline = require("node:readline/promises");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const email = await rl.question(
    "Enter the admin email you use to log in: "
  );

  const password = await rl.question(
    "Enter your admin password: "
  );

  const configuredEmail = process.env.ADMIN_EMAIL || "";
  const hash = process.env.ADMIN_PASSWORD_HASH || "";
  const secret = process.env.AUTH_SECRET || "";

  const emailMatches =
    email.trim().toLowerCase() ===
    configuredEmail.trim().toLowerCase();

  const validHash =
    /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash);

  let passwordMatches = false;

  if (validHash) {
    passwordMatches = await bcrypt.compare(password, hash);
  }

  console.log("\n--- ADMIN DIAGNOSTICS ---");
  console.log("ADMIN_EMAIL configured:", Boolean(configuredEmail));
  console.log("Email matches:", emailMatches);
  console.log("Password hash configured:", Boolean(hash));
  console.log("Bcrypt hash format valid:", validHash);
  console.log("Password matches hash:", passwordMatches);
  console.log("AUTH_SECRET configured:", Boolean(secret));

  rl.close();
}

main().catch(console.error);
