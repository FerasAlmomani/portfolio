// Pulls live contribution stats with the GitHub CLI (uses your local `gh auth`)
// and writes data/stats.json. Private repo names are reduced to counts per repo.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { companyOnSite } from './company.mjs';
const USER = 'FerasAlmomani', ORG = 'Zero2Mill';
const gh = (args) => JSON.parse(execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 << 20 }));
const prs = gh(['search', 'prs', '--author', USER, '--limit', '1000', '--json', 'repository,state,createdAt,closedAt']);
const merged = gh(['search', 'prs', '--author', USER, '--merged', '--limit', '1000', '--json', 'repository']);
const commits = gh(['api', '-X', 'GET', 'search/commits', '-f', `q=author:${USER}`, '--jq', '{total_count}']).total_count;
const perRepo = {};
for (const p of merged) { const n = p.repository.nameWithOwner; perRepo[n] = (perRepo[n] || 0) + 1; }
const orgRepos = Object.entries(perRepo).filter(([n]) => n.startsWith(ORG + '/'));
const stats = {
  updated: new Date().toISOString().slice(0, 10),
  prs: prs.length,
  merged: merged.length,
  commits,
  clientRepos: orgRepos.length,
  // per-repo counts are published only while the company section is on the site
  ...(companyOnSite ? { repos: Object.fromEntries(orgRepos.map(([n, c]) => [n.split('/')[1], c]).sort((a, b) => b[1] - a[1])) } : {}),
  firstPr: prs.map(p => p.createdAt).sort()[0]?.slice(0, 10)
};
writeFileSync(new URL('../data/stats.json', import.meta.url), JSON.stringify(stats, null, 2) + '\n');
console.log(`stats: ${stats.merged}/${stats.prs} PRs merged, ${stats.commits} commits, ${stats.clientRepos} repos`);
