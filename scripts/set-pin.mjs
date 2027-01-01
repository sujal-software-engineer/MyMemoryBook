#!/usr/bin/env node
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { hash } from "@node-rs/argon2";

const PIN_PATTERN = /^\d{6,12}$/;

function escapeForDotenvExpand(value) {
  return value.replace(/\$/g, "\\$");
}

function upsertEnvVar(content, key, value) {
  const line = `${key}=${value}`;
  const regex = new RegExp(`^${key}=.*$`, "m");
  if (regex.test(content)) {
    return content.replace(regex, line);
  }
  const suffix = content.length > 0 && !content.endsWith("\n") ? "\n" : "";
  return `${content}${suffix}${line}\n`;
}

function hasNonEmptyEnvVar(content, key) {
  const match = content.match(new RegExp(`^${key}=(.*)$`, "m"));
  if (!match) return false;
  return match[1].trim().length > 0;
}

function promptHidden(label) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error("TTY required for interactive prompt."));
      return;
    }

    process.stdout.write(label);
    const stdin = process.stdin;
    const wasRaw = Boolean(stdin.isRaw);
    stdin.setRawMode(true);
    stdin.resume();

    let value = "";

    const cleanup = () => {
      stdin.setRawMode(wasRaw);
      stdin.pause();
      stdin.removeListener("data", onData);
    };

    const onData = (chunk) => {
      const str = chunk.toString("utf8");
      for (const ch of str) {
        if (ch === "\u0003") {
          cleanup();
          process.stdout.write("\n");
          reject(new Error("Cancelled."));
          return;
        }
        if (ch === "\r" || ch === "\n") {
          cleanup();
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (ch === "\u007f" || ch === "\b") {
          if (value.length > 0) {
            value = value.slice(0, -1);
          }
          continue;
        }
        if (ch >= " " && ch <= "~") {
          value += ch;
        }
      }
    };

    stdin.on("data", onData);
  });
}

async function readPins() {
  if (!process.stdin.isTTY) {
    const chunks = [];
    for await (const chunk of process.stdin) {
      chunks.push(chunk);
    }
    const line = Buffer.concat(chunks).toString("utf8").trim().split(/\r?\n/)[0] ?? "";
    if (!PIN_PATTERN.test(line)) {
      throw new Error("PIN must be 6 to 12 digits.");
    }
    return line;
  }

  const first = (await promptHidden("Enter new PIN (6-12 digits): ")).trim();
  if (!PIN_PATTERN.test(first)) {
    throw new Error("PIN must be 6 to 12 numeric digits.");
  }

  const second = (await promptHidden("Confirm new PIN: ")).trim();
  if (first !== second) {
    throw new Error("PINs did not match.");
  }

  return first;
}

function resolveTargetFiles(argv) {
  if (argv.includes("--both")) {
    return [".env.local", ".env.production"];
  }
  if (argv.includes("--prod")) {
    return [".env.production"];
  }
  const idx = argv.indexOf("--env");
  if (idx !== -1 && argv[idx + 1]) {
    return [argv[idx + 1]];
  }
  return [".env.local"];
}

async function main() {
  const argv = process.argv.slice(2);
  const targetFiles = resolveTargetFiles(argv);

  const pin = await readPins();
  const argonHash = await hash(pin);
  const escapedHash = escapeForDotenvExpand(argonHash);

  for (const relPath of targetFiles) {
    const absPath = path.resolve(process.cwd(), relPath);
    let content = existsSync(absPath) ? readFileSync(absPath, "utf8") : "";
    content = upsertEnvVar(content, "PIN_HASH", escapedHash);

    if (!hasNonEmptyEnvVar(content, "SESSION_SECRET")) {
      const secret = randomBytes(32).toString("base64");
      content = upsertEnvVar(content, "SESSION_SECRET", secret);
      console.log(`Generated SESSION_SECRET in ${relPath}.`);
    }

    writeFileSync(absPath, content, { encoding: "utf8", mode: 0o600 });
    console.log(`Updated PIN_HASH in ${relPath}.`);
  }

  console.log(
    "Done. Note: local .env* files escape $ as \\$ for Next.js dotenv-expand; in Vercel dashboard env vars, use the unescaped $argon2id$... string."
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Failed to set PIN.");
  process.exit(1);
});
