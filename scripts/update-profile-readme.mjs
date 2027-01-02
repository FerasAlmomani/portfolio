// Rewrites the <!--STATS--> block of the GitHub profile README (../profile/README.md).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fullProfile } from './company.mjs';
const f = new URL('../../profile/README.md', import.meta.url);
if (!existsSync(f)) process.exit(0);
const S = JSON.parse(readFileSync(new URL('../data/stats.json', import.meta.url)));
const P = fullProfile();
const n = (v) => Number(v).toLocaleString('en-US');
const block = `<!--STATS-->
| Merged PRs | Commits | Production codebases | Client sites live |
| :---: | :---: | :---: | :---: |
| **${n(S.merged)}+** | **${n(S.commits)}** | **${S.clientRepos}** | **${P.clients.filter((c) => c.url).length}** |

<sub>Most of this work lives in private client repositories, so it barely shows on the contribution graph. Updated automatically on ${S.updated}.</sub>
<!--/STATS-->`;
const s = readFileSync(f, 'utf8');
writeFileSync(f, s.replace(/<!--STATS-->[\s\S]*?<!--\/STATS-->/, block));
