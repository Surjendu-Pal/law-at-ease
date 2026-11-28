import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const projectRoot = process.cwd();
const standaloneRoot = resolve(projectRoot, ".next/standalone");
const standaloneNext = join(standaloneRoot, ".next");

mkdirSync(standaloneNext, { recursive: true });
cpSync(resolve(projectRoot, ".next/static"), join(standaloneNext, "static"), { recursive: true, force: true });

const publicDirectory = resolve(projectRoot, "public");
if (existsSync(publicDirectory)) {
  cpSync(publicDirectory, join(standaloneRoot, "public"), { recursive: true, force: true });
}

process.chdir(standaloneRoot);
await import(pathToFileURL(join(standaloneRoot, "server.js")).href);
