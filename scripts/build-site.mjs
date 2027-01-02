// Prerenders the portfolio from data/profile.json + data/stats.json so the
// content is in the HTML source (search engines, AI answer engines, link
// previews, no-JS clients), and writes the SEO/GEO files:
//   index.html (sections, stats, JSON-LD, inline data), sitemap.xml, robots.txt, llms.txt
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteProfile } from './company.mjs';
import { prepare, renderAll, renderEvents } from '../assets/js/render.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const { P, copy } = siteProfile();
let S = {};
try { S = JSON.parse(read('data/stats.json')); } catch {}
const ctx = prepare(P, S);
const { fill } = ctx;
const SITE = P.website.replace(/\/?$/, '/');
const today = (S.updated || new Date().toISOString()).slice(0, 10);
const num = (k) => (ctx.S[k] ?? 0).toLocaleString('en-US');

/* ---------- index.html ---------- */
let html = read('index.html');
let E = [];
try { E = JSON.parse(read('data/events.json')); } catch {}
html = html.replace(/<!--CLIENTS-->[\s\S]*?<!--\/CLIENTS-->/, () => `<!--CLIENTS-->${copy.clientsSection}<!--/CLIENTS-->`);
html = html.replace(/<section class="work[^"]*" id="work">/, `<section class="work${ctx.showcase.length < 10 ? ' few' : ''}" id="work">`);
const out = {
  ...renderAll(ctx), eventGrid: renderEvents(E), workEyebrow: copy.workEyebrow, workTitle: copy.workTitle,
  stat4: `<b data-count="${copy.stat4.key}">${num(copy.stat4.key)}</b><span>${copy.stat4.label}</span>`
};
for (const [id, h] of Object.entries(out)) {
  const re = new RegExp(`(id="${id}"[^>]*>)<!--R-->[\\s\\S]*?<!--/R-->`);
  if (!re.test(html)) throw new Error(`marker missing for #${id}`);
  html = html.replace(re, (_, open) => `${open}<!--R-->${h}<!--/R-->`);
}
html = html.replace(/(<b data-count="(\w+)">)[^<]*(<\/b>)/g, (_, a, k, b) => `${a}${num(k)}${k === 'merged' ? '+' : ''}${b}`);

const fillCopy = (s) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => num(k));
const desc = `Feras Almomani is a full-stack software engineer in Amman, Jordan: Drupal 11, PHP, JavaScript and Swift. ${num('merged')}+ merged pull requests across ${num('clientRepos')} production codebases, ${fillCopy(copy.metaTail)}`;
html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${desc}">`);
html = html.replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="Drupal 11 · PHP · JavaScript · Swift. ${num('merged')}+ merged PRs across ${num('clientRepos')} production codebases.">`);

const person = { '@id': SITE + '#person' };
const skills = P.skills.filter((g) => g.group !== 'Practice').flatMap((g) => g.items.map((i) => i.replace(/\s*\(.*\)/, '')));
const absUrl = (u) => (u && !/^https?:/.test(u) ? SITE + u.replace(/^\.?\//, '') : u);
const ld = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': SITE + '#website', url: SITE, name: 'Feras Almomani', inLanguage: 'en', publisher: person },
    {
      '@type': 'ProfilePage', '@id': SITE + '#webpage', url: SITE, name: `${P.name} · ${P.title}`, description: desc,
      isPartOf: { '@id': SITE + '#website' }, mainEntity: person, about: person, dateModified: today, inLanguage: 'en',
      primaryImageOfPage: SITE + 'assets/img/og.jpg'
    },
    {
      '@type': 'Person', ...person, name: P.name, givenName: 'Feras', familyName: 'Almomani',
      jobTitle: P.title, description: fill(P.summary), url: SITE, image: SITE + 'assets/img/feras.webp',
      email: 'mailto:' + P.email,
      address: { '@type': 'PostalAddress', addressLocality: 'Amman', addressCountry: 'JO' },
      nationality: { '@type': 'Country', name: 'Jordan' },
      sameAs: [P.github, P.linkedin],
      worksFor: { '@type': 'Organization', name: 'Nerdberry', url: 'https://nerdberryinc.com' },
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'Yarmouk University', address: 'Irbid, Jordan', url: 'https://www.yu.edu.jo' },
      hasOccupation: { '@type': 'Occupation', name: P.title, occupationLocation: { '@type': 'City', name: 'Amman, Jordan' }, skills: skills.join(', ') },
      award: P.awards,
      hasCredential: [{ '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: P.education.degree, recognizedBy: { '@type': 'CollegeOrUniversity', name: 'Yarmouk University' } }, ...(P.credentials || []).map((c) => ({ '@type': 'EducationalOccupationalCredential', credentialCategory: 'certificate', name: c.name, url: c.url, dateCreated: c.date, recognizedBy: { '@type': 'CollegeOrUniversity', name: 'Al Hussein Technical University' } }))],
      knowsAbout: skills,
      knowsLanguage: ['Arabic', 'English']
    },
    {
      '@type': 'ItemList', '@id': SITE + '#events', name: 'Events, hackathons and conferences attended by Feras Almomani',
      itemListElement: E.map((e, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: {
          '@type': 'Event', name: e.event, startDate: e.date, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
          location: { '@type': 'Place', name: e.place, address: { '@type': 'PostalAddress', addressCountry: 'JO' } },
          image: e.photos.slice(0, 3).map((p) => absUrl(p.src)), attendee: person
        }
      }))
    },
    {
      '@type': 'ItemList', '@id': SITE + '#projects', name: 'Products and projects by Feras Almomani',
      itemListElement: [...P.products, ...P.projects].map((p, i) => {
        const link = p.url || p.links?.[0]?.url;
        const repo = p.repo || p.links?.find((l) => /github\.com/.test(l.url))?.url;
        return {
          '@type': 'ListItem', position: i + 1,
          item: {
            '@type': repo ? 'SoftwareSourceCode' : 'CreativeWork', name: p.name,
            description: p.desc || p.bullets?.[0], ...(link ? { url: link } : {}), ...(repo ? { codeRepository: repo } : {}),
            ...(p.shot ? { image: absUrl(p.shot) } : {}), author: person
          }
        };
      })
    },
    ...(P.clients.length ? [{
      '@type': 'ItemList', '@id': SITE + '#client-work', name: 'Nerdberry client websites worked on by Feras Almomani as an employee',
      itemListElement: P.clients.filter((c) => c.url).map((c, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: { '@type': 'WebSite', name: c.name, url: c.url, description: c.note, contributor: person, creator: { '@type': 'Organization', name: 'Nerdberry', url: 'https://nerdberryinc.com' } }
      }))
    }] : [])
  ]
};
const jsonScript = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
html = html.replace(/<!--LDJSON-->[\s\S]*?<!--\/LDJSON-->/, `<!--LDJSON--><script type="application/ld+json">${jsonScript(ld)}</script><!--/LDJSON-->`);

// inline the data main.js needs, saving two requests on first load
const dataTag = `<script id="site-data" type="application/json">${jsonScript([P, S])}</script>`;
html = html.replace(/<script id="site-data"[\s\S]*?<\/script>\n?/, '');
html = html.replace('<script type="module" src="assets/js/main.js"></script>', `${dataTag}\n<script type="module" src="assets/js/main.js"></script>`);
writeFileSync(join(root, 'index.html'), html);

/* ---------- sitemap.xml ---------- */
writeFileSync(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <image:image><image:loc>${SITE}assets/img/feras.webp</image:loc></image:image>
    <image:image><image:loc>${SITE}assets/img/og.jpg</image:loc></image:image>
  </url>
  <url><loc>${SITE}cv/Feras_Almomani_CV.pdf</loc><lastmod>${today}</lastmod><priority>0.8</priority></url>
  <url><loc>${SITE}llms.txt</loc><lastmod>${today}</lastmod><priority>0.5</priority></url>
</urlset>
`);

/* ---------- robots.txt (served at /portfolio/; the root copy lives in the user-site repo) ---------- */
writeFileSync(join(root, 'robots.txt'), `# Search engines and AI assistants are welcome to index and cite this portfolio.
User-agent: *
Allow: /

User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Applebot-Extended
Allow: /

Sitemap: ${SITE}sitemap.xml
`);

/* ---------- llms.txt ---------- */
const md = [];
md.push(`# ${P.name}`, '', `> ${P.title} based in ${P.location}. ${fill(P.summary)}`, '');
md.push('## Quick facts', '',
  `- Role: ${P.experience[0].role} at ${P.experience[0].company} (${P.experience[0].dates}), ${P.experience[0].location}`,
  `- Track record: ${num('merged')}+ merged pull requests, ${num('commits')}+ commits, ${num('clientRepos')} production codebases${ctx.S.liveSites ? `, ${ctx.S.liveSites} live client sites` : ''}`,
  `- Education: ${P.education.degree}, ${P.education.school} (${P.education.dates})`,
  `- Open to: full-time software engineering roles`,
  `- Contact: ${P.email} · ${P.linkedin} · ${P.github}`,
  `- Portfolio: ${SITE} · CV (PDF): ${SITE}cv/Feras_Almomani_CV.pdf`, '');
md.push('## Experience', '');
for (const e of P.experience) {
  md.push(`### ${e.role}, ${e.company} (${e.dates}, ${e.location})`, '', ...e.bullets.map((b) => `- ${fill(b)}`));
  if (e.note) md.push('', e.note);
  md.push('');
}
md.push('## Products', '');
for (const p of P.products) md.push(`- **${p.name}** (${p.kind}${p.status ? ', ' + p.status : ''}): ${p.desc}${p.url ? ` Live: ${p.url}` : ''}${p.repo ? ` Source: ${p.repo}` : ''}`);
md.push('', '## Hackathons and academic projects', '');
for (const p of P.projects) md.push(`- **${p.name}** (${p.context}; ${p.stack}): ${p.bullets.join(' ')}${(p.links || []).map((l) => ` ${l.label}: ${l.url}`).join('')}`);
if (P.lab?.length) { md.push('', '## Ventures and prototypes in progress', ''); for (const p of P.lab) md.push(`- **${p.name}** (${p.context}; ${p.stack}): ${p.desc}`); }
if (ctx.clients.length) md.push('', '## Client websites (company work as a Nerdberry employee, not freelance or personal; repositories are private)', '');
for (const c of ctx.clients) md.push(`- ${c.name}${c.url ? ` (${c.url})` : ''}: ${c.sector}. ${c.note}`);
md.push('', '## Skills', '', ...P.skills.map((g) => `- ${g.group}: ${g.items.join(', ')}`));
md.push('', '## Awards', '', ...P.awards.map((a) => `- ${a}`));
if (E.length) md.push('', '## Events attended (with photos on the portfolio)', '', ...E.map((e) => `- ${e.event}: ${e.date}, ${e.place}`));
md.push('', '## Leadership', '', ...P.leadership.map((l) => `- ${l}`), '');
writeFileSync(join(root, 'llms.txt'), md.join('\n'));

console.log(`site built: ${Object.keys(out).length} sections prerendered, JSON-LD, sitemap.xml, robots.txt, llms.txt (${today})`);
