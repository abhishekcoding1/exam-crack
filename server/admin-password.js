"use strict";

// Sets (or resets) the password an admin uses to sign in at /admin.
//   npm run admin:password -- admin@example.com
// The password is read from the keyboard (hidden) or from standard input, never from the command line,
// so it does not end up in shell history. A new email is created as a Super Admin.

const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mysql = require("mysql2/promise");
const { createDb } = require("./db");
const { setAdminPassword } = require("./admin-system");

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    process.stdout.write(prompt);
    input.setRawMode(true);
    input.resume();
    input.setEncoding("utf8");
    let value = "";
    const onData = chunk => {
      for (const character of chunk) {
        if (character === "\u0003") { input.setRawMode(false); reject(new Error("Cancelled.")); return; }
        if (character === "\r" || character === "\n") {
          input.setRawMode(false);
          input.pause();
          input.off("data", onData);
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (character === "\u007f" || character === "\b") value = value.slice(0, -1);
        else value += character;
      }
    };
    input.on("data", onData);
  });
}

async function readPiped() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "");
}

async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("Usage: npm run admin:password -- admin@example.com");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set in .env.");
  let password;
  if (process.stdin.isTTY) {
    password = await readHidden("New admin password: ");
    const confirm = await readHidden("Repeat the password: ");
    if (password !== confirm) throw new Error("The passwords did not match. Nothing was changed.");
  } else {
    password = await readPiped();
  }
  const db = createDb(process.env.DATABASE_URL, mysql);
  try {
    const result = await setAdminPassword(db, email, password);
    console.log(`${result.created ? "Created" : "Updated"} ${result.role === "super_admin" ? "Super Admin" : "partner"} ${result.email}. They can now sign in at /admin with this password.`);
  } finally {
    await db.end();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
