/* Lets a plain Node script import the app's own TypeScript data (src/data, src/lib) the way the app does: it adds the
   .ts the app leaves out of relative imports and resolves the "@/" alias. Used by fetch-link-previews.mjs. */
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");

export async function resolve(specifier, context, next) {
  let file = null;
  if (specifier.startsWith("@/")) file = path.join(SRC, specifier.slice(2));
  else if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) file = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
  if (file && !path.extname(file) || (file && path.extname(file) && !existsSync(file))) {
    for (const c of [`${file}.ts`, `${file}.tsx`, path.join(file, "index.ts")]) if (existsSync(c)) return next(pathToFileURL(c).href, context);
  }
  if (file && existsSync(file)) return next(pathToFileURL(file).href, context);
  return next(specifier, context);
}
