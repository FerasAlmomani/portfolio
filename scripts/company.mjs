// Company work samples live outside this repository. They appear on the site
// only while data/company.json exists; the CV always reads the private copy.
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL('../' + p, import.meta.url));
const json = (f) => JSON.parse(readFileSync(f, 'utf8'));
const published = here('data/company.json');
const privateFile = join(process.env.COMPANY_DIR || join(homedir(), '.career-kit/company-work-private'), 'company.json');
export const companyOnSite = existsSync(published);

const merge = (P, C) => ({
  ...P, clients: C.clients,
  experience: P.experience.map((e) => ({ ...e, ...C.experience[e.company] }))
});
const ownCopy = {
  workEyebrow: 'Selected work', workTitle: 'Things I\'ve built, solo and with teams',
  stat4: { key: 'ownProjects', label: 'products, prototypes and hackathon projects' },
  metaTail: 'native macOS apps, an IoT greenhouse and NASA Space Apps hackathon projects.',
  clientsSection: ''
};

export function siteProfile() {
  const P = json(here('data/profile.json'));
  if (!companyOnSite) return { P: { ...P, clients: [] }, copy: ownCopy };
  const C = json(published);
  return { P: merge(P, C), copy: C.copy };
}

export function fullProfile() {
  const f = existsSync(privateFile) ? privateFile : published;
  if (!existsSync(f)) throw new Error(`company data not found (${privateFile}); refusing to build an incomplete CV`);
  return merge(json(here('data/profile.json')), json(f));
}
