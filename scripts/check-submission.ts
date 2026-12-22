/* Tests the Larpathon submission requirements for real. Run: npm run check */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const s = JSON.parse(readFileSync("docs/submission.json", "utf8"));
const repo = new URL(s.repo).pathname.slice(1);
const run = (cmd: string) => spawnSync(cmd, { shell: true, encoding: "utf8" });
const git = (args: string) => run(`git ${args}`).stdout.trim();
type Result = [ok: boolean, detail: string];

async function site(url: string): Promise<Result> {
  if (!url) return [false, "not set in docs/submission.json"];
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  return [res.ok, `${url} answered ${res.status}`];
}

const checks: [string, () => Result | Promise<Result>][] = [
  ["Repo is public and new", async () => {
    const res = await fetch(`https://api.github.com/repos/${repo}`, { signal: AbortSignal.timeout(20_000) });
    const r = await res.json();
    if (!res.ok) return [false, `GitHub answered ${res.status}`];
    return [!r.private && new Date(r.created_at) > new Date(s.repoMustBeCreatedAfter), `created ${r.created_at}`];
  }],
  ["First commit is inside the sprint", () => {
    const first = git("log --reverse --format=%cI").split("\n")[0];
    return [new Date(first) > new Date(s.repoMustBeCreatedAfter), first];
  }],
  ["Everything is committed and pushed", () => {
    git("fetch origin main");
    const dirty = git("status --porcelain");
    const ahead = git("rev-list origin/main..HEAD --count");
    return [!dirty && ahead === "0", `${dirty ? "uncommitted changes" : "clean"}, ${ahead} unpushed`];
  }],
  ["No keys in git", () => {
    const envFiles = git("ls-files").split("\n").filter((f) => /(^|\/)\.env/.test(f) && f !== ".env.example");
    const leaked = git('grep -lE "sk-ant-[A-Za-z0-9]{8}|AIza[A-Za-z0-9_-]{30}" HEAD');
    return [!envFiles.length && !leaked, [...envFiles, leaked].filter(Boolean).join(", ") || "none found"];
  }],
  ["Types and tests pass", () => {
    const failed = ["typecheck", "test"].filter((n) => run(`npm run ${n}`).status !== 0);
    return [!failed.length, failed.length ? `failing: ${failed.join(", ")}` : "both pass"];
  }],
  ["AI results are measured", () => {
    if (!existsSync("docs/eval-results.json")) return [false, "run npm run eval"];
    const { summary } = JSON.parse(readFileSync("docs/eval-results.json", "utf8"));
    return [true, `marker ${summary.markerAgreement}, unearned credit ${summary.unearnedCredit}`];
  }],
  ["Live app works", () => site(s.liveUrl)],
  ["Custom domain works", () => site(s.customDomain)],
  ["Demo video is up", () => site(s.videoUrl)],
  ["Video is 60-90 seconds", () => [s.videoSeconds >= 60 && s.videoSeconds <= 90, `${s.videoSeconds}s`]],
  ["README has the links and AI disclosure", () => {
    if (!existsSync("README.md")) return [false, "README.md is missing"];
    const text = readFileSync("README.md", "utf8");
    const missing = [s.liveUrl, s.videoUrl].filter((u) => !u || !text.includes(u)).length;
    return [!missing && /codex/i.test(text) && /claude/i.test(text), missing ? `${missing} link(s) missing` : "links present"];
  }],
];

const results = await Promise.all(
  checks.map(async ([name, test]) => {
    try {
      const [ok, detail] = await test();
      return { ok, name, detail };
    } catch (err) {
      return { ok: false, name, detail: err instanceof Error ? err.message : String(err) };
    }
  }),
);
for (const r of results) console.log(`${r.ok ? "PASS" : "TODO"}  ${r.name}: ${r.detail}`);
const left = Math.round((new Date(s.deadline).getTime() - Date.now()) / 60_000);
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} ready. ${left > 0 ? `${left} minutes to the deadline.` : "The deadline has passed."}`);
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
