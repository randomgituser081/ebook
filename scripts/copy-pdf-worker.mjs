// Copies pdf.js's worker next to the site's public files, so the reader can load it.
// Runs before `dev` and `build` (see package.json).
import { copyFileSync, mkdirSync } from "fs";
import { createRequire } from "module";
import path from "path";

const require = createRequire(import.meta.url);
const source = path.join(path.dirname(require.resolve("pdfjs-dist/package.json")), "build", "pdf.worker.min.mjs");
mkdirSync("public", { recursive: true });
copyFileSync(source, path.join("public", "pdf.worker.min.mjs"));
console.log("[reader] pdf.js worker copied to public/");
