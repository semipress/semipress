import { writeReference } from "../cli/src/docs/reference.ts";

const check = process.argv.includes("--check");
const stale = writeReference(check);
if (check) {
  if (stale.length) { console.error(`Out of date: ${stale.join(", ")}\nRun: npm run docs:reference`); process.exit(1); }
  console.log("Reference pages are current.");
} else {
  console.log(stale.length ? `Wrote ${stale.join(", ")}` : "Reference pages already current.");
}
