// Runs the end-to-end tests against your LOCAL Supabase (never your live project):
//   1. npx supabase start      (Docker Desktop must be running)
//   2. npm run e2e:local
// It reads the local keys, seeds the local database with the demo accounts, starts the app and runs
// Playwright. Extra arguments go to Playwright, e.g. `npm run e2e:local -- --headed`.

import { spawnSync } from "node:child_process";

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function run(command, args, env) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: true,
    env,
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const status = spawnSync("npx supabase status -o json", {
  shell: true,
  encoding: "utf8",
});
let info;
try {
  const text = status.stdout ?? "";
  info = JSON.parse(text.slice(text.indexOf("{")));
} catch {
  fail(
    "Could not read the local Supabase status. Start it first with: npx supabase start",
  );
}

const url = info.API_URL;
const publishable = info.PUBLISHABLE_KEY ?? info.ANON_KEY;
const secret = info.SECRET_KEY ?? info.SERVICE_ROLE_KEY;
if (!url || !publishable || !secret) {
  fail(
    `The local status output has no URL or keys. Fields found: ${Object.keys(info).join(", ")}`,
  );
}
if (!/127\.0\.0\.1|localhost/.test(url)) {
  fail(`Refusing to run: ${url} does not look like a local Supabase.`);
}

const password = process.env.E2E_PASSWORD ?? "e2e-Password-1";
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishable,
  SUPABASE_SERVICE_ROLE_KEY: secret,
  SEED_PASSWORD: password,
  E2E_PASSWORD: password,
};

console.log("Seeding the local database…");
run("node", ["scripts/seed.mjs"], env);

if (process.env.CI) {
  // CI runs the built app, and the Supabase address is baked in when it is built.
  console.log("Building the app against the local database…");
  run("npm", ["run", "build"], env);
}

console.log("Running the end-to-end tests…");
run("npx", ["playwright", "test", ...process.argv.slice(2)], env);
