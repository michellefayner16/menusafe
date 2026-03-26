/**
 * Syncs .env.local → Vercel (production, preview, development).
 * Passes values via stdin so long JWTs and special characters are safe on Windows.
 *
 * Preview: `env update` first. New Preview keys need VERCEL_PREVIEW_GIT_BRANCH (a real
 * non-main branch on GitHub) or add once in the Vercel dashboard for Preview.
 *
 * Usage: node scripts/sync-env-to-vercel.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const envPath = join(root, ".env.local");
const previewBranch = process.env.VERCEL_PREVIEW_GIT_BRANCH?.trim() || "";

function parseEnvFile(content) {
  const out = [];
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const name = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!name) continue;
    out.push({ name, value });
  }
  return out;
}

function isSensitive(name) {
  return /SECRET|SERVICE_ROLE|PASSWORD|WEBHOOK_SECRET|^OPENAI_API_KEY$/i.test(name);
}

/** Run Vercel CLI; pass secret value on stdin (no --value) to avoid shell escaping issues. */
function vercel(args, stdinValue) {
  return spawnSync("npx", args, {
    cwd: root,
    input: stdinValue !== undefined ? String(stdinValue) : undefined,
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
    shell: true,
    windowsHide: true,
  });
}

function setProdOrDev(name, value, target, sensitive) {
  // Vercel does not allow "sensitive" env vars on the Development target (see API error).
  if (target === "development" && sensitive) {
    return {
      ok: false,
      skip: true,
      err:
        "Vercel blocks sensitive variables for Development. Use .env.local when running `next dev` / `vercel dev` locally.",
    };
  }

  const addArgs = ["vercel@latest", "env", "add", name, target];
  if (sensitive) addArgs.push("--sensitive");
  addArgs.push("--yes", "--force");

  let r = vercel(addArgs, value);
  if (r.status === 0) return { ok: true, mode: "add" };

  const updateArgs = ["vercel@latest", "env", "update", name, target];
  if (sensitive) updateArgs.push("--sensitive");
  updateArgs.push("--yes");

  r = vercel(updateArgs, value);
  if (r.status === 0) return { ok: true, mode: "update" };

  return { ok: false, err: r.stderr || r.stdout || `exit ${r.status}` };
}

function setPreview(name, value, sensitive) {
  const updateArgs = ["vercel@latest", "env", "update", name, "preview"];
  if (sensitive) updateArgs.push("--sensitive");
  updateArgs.push("--yes");

  let r = vercel(updateArgs, value);
  if (r.status === 0) return { ok: true, mode: "update" };

  if (!previewBranch) {
    return {
      ok: false,
      skip: true,
      err:
        "No Preview variable to update. Set VERCEL_PREVIEW_GIT_BRANCH to an existing non-production branch, or add this key for Preview in the Vercel dashboard.",
    };
  }

  const addArgs = [
    "vercel@latest",
    "env",
    "add",
    name,
    "preview",
    previewBranch,
  ];
  if (sensitive) addArgs.push("--sensitive");
  addArgs.push("--yes", "--force");

  r = vercel(addArgs, value);
  if (r.status === 0) return { ok: true, mode: `add@${previewBranch}` };

  return { ok: false, err: r.stderr || r.stdout || `exit ${r.status}` };
}

const entries = parseEnvFile(readFileSync(envPath, "utf8"));
const targets = ["production", "preview", "development"];

if (previewBranch) {
  console.log(`Using VERCEL_PREVIEW_GIT_BRANCH=${previewBranch} for new Preview keys.\n`);
}

for (const { name, value } of entries) {
  const sensitive = isSensitive(name);
  for (const target of targets) {
    let result;
    if (target === "preview") {
      result = setPreview(name, value, sensitive);
      if (result.skip) {
        console.warn(`SKIP ${name} → preview: ${result.err}\n`);
        continue;
      }
    } else {
      result = setProdOrDev(name, value, target, sensitive);
      if (result.skip) {
        console.warn(`SKIP ${name} → development: ${result.err}\n`);
        continue;
      }
    }

    if (!result.ok) {
      console.error(`Failed: ${name} (${target})\n${result.err}`);
      process.exit(1);
    }
    process.stdout.write(`OK ${name} → ${target} (${result.mode})\n`);
  }
}

console.log(`\nDone: ${entries.length} variable(s) × ${targets.length} environment(s).`);
