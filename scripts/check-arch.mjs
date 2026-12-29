// F-08:架构 lint。node scripts/check-arch.mjs
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const errors = [];
for (const f of walk("src").filter((f) => /\.tsx?$/.test(f))) {
  readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    const code = line.replace(/\/\/.*$|^\s*\*.*$|\/\*.*?\*\//g, "");
    // layout.tsx 的首帧内联脚本是唯一例外
    if (/\blocalStorage\./.test(code) && !/lib\/storage\.ts$|app\/layout\.tsx$/.test(f)) errors.push(`${f}:${i + 1} 裸 localStorage(用 lib/storage)`);
  });
}
for (const f of [...walk("src"), ...walk("scripts"), ...walk("feat"), ...walk("docs"), "AGENTS.md", "TODO.md"]) {
  if (/\b(ghp_|github_pat_|hf_)[A-Za-z0-9_]{30,}/.test(readFileSync(f, "utf8"))) errors.push(`${f}: 疑似密钥`);
}
console.log(errors.length ? errors.join("\n") : "arch ok");
process.exit(errors.length ? 1 : 0);
