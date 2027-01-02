// Builds the ATS-friendly CV (HTML -> PDF via headless Chrome, plus DOCX)
// from data/profile.json + data/stats.json. Run: npm run cv
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as D from 'docx';
import { fullProfile } from '../scripts/company.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => JSON.parse(readFileSync(path.join(root, p), 'utf8'));
const stats = existsSync(path.join(root, 'data/stats.json')) ? read('data/stats.json') : {};
const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => (stats[k] ?? '').toLocaleString('en-US'));
const P = JSON.parse(fill(JSON.stringify(fullProfile())));
const OUT = path.join(root, 'cv', 'Feras_Almomani_CV');
const host = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

// Keep the CV to the strongest items; the portfolio shows everything.
const products = P.products.filter((p) => ['Trackrim', 'ClipShelf', 'Marasim'].includes(p.name));
const plink = (p) => (p.url || p.repo) ? ' ' + host(p.url || p.repo) : '';
const clientNames = P.clients.filter((c) => c.url).map((c) => c.name);
const cvSkills = P.skills.filter((g) => g.group !== 'Practice');
const cvAwards = P.awards.filter((a) => !/^(FinTech Rally|NASA Space Apps Challenge 2024|IEEEXtreme|SAXEED|Bridging Cultural|IEEE Computer Society SYP|Events attended:)/.test(a));
const cvShort = { 'NASA Space Apps Challenge 2023': 'NASA Space Apps Challenge 2023: Global Nominee, 3rd of 40 teams in Amman, JOD 300 team prize (Marina Guardian); NASA and HTU certificates.', 'Certificates': 'Certificates: HTUx HTML, CSS & Basic Concepts (2024); NVIDIA DLI NLP (2025); NCSC Cybersecurity (2023).' };
for (let i = 0; i < cvAwards.length; i++) { const k = Object.keys(cvShort).find((p) => cvAwards[i].startsWith(p)); if (k) cvAwards[i] = cvShort[k]; }
cvAwards.splice(1, 0, 'IEEEXtreme 16.0 and 17.0; SAXEED.ECO & DAAD Sustainability Hackathon 2025; NASA Space Apps 2024; INJAZ × MIT workshop certificate 2025.');
const cvProjects = P.projects.filter((p) => !/Orrery/.test(p.name));
const plinks = (p) => (p.links || []).map((l) => host(l.url)).join(' | ');

/* ---------------- HTML / PDF ---------------- */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const ul = (a) => `<ul>${a.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`;
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${P.name} CV</title>
<style>
@page{size:A4;margin:12mm 14mm}
body{font-family:Calibri,Carlito,Arial,Helvetica,sans-serif;font-size:10pt;line-height:1.3;color:#111;margin:0}
h1{font-size:21pt;margin:0;letter-spacing:.5px}
.t{font-size:11.5pt;font-weight:600;margin:1px 0 3px}
.c{font-size:9.6pt;color:#222}
.c a{color:#111;text-decoration:none}
h2{font-size:10.8pt;text-transform:uppercase;letter-spacing:.8px;border-bottom:1px solid #111;margin:8px 0 3px;padding-bottom:1px}
p{margin:0 0 3px}
ul{margin:2px 0 4px;padding-left:15px}
li{margin:0 0 1.5px}
.r{display:flex;justify-content:space-between;font-weight:700}
.s{font-style:italic;font-size:9.6pt}
.sk b{font-weight:700}
.sk p{margin:0 0 1px}
</style></head><body>
<h1>${esc(P.name.toUpperCase())}</h1>
<div class="t">${esc(P.title)}</div>
<div class="c">${esc(P.location)} | ${esc(P.phone)} | <a href="mailto:${P.email}">${P.email}</a><br>
<a href="${P.linkedin}">${host(P.linkedin)}</a> | <a href="${P.github}">${host(P.github)}</a> | <a href="${P.website}">${host(P.website)}</a></div>

<h2>Professional Summary</h2><p>${esc(P.summary)}</p>

<h2>Technical Skills</h2><div class="sk">${cvSkills.map((s) => `<p><b>${esc(s.group)}:</b> ${esc(s.items.join(', '))}</p>`).join('')}</div>

<h2>Professional Experience</h2>
${P.experience.map((e) => `<div class="r"><span>${esc(e.role)}</span><span>${esc(e.dates)}</span></div>
<div class="s">${esc(e.company)}, ${esc(e.location)}</div>${ul(e.bullets)}
<p><b>Nerdberry client projects (company work as an employee, not freelance; private repositories):</b> ${esc(clientNames.join(', '))}.</p>`).join('')}

<h2>Projects</h2>
${products.map((p) => `<div class="r"><span>${esc(p.name)} (${esc(p.kind)})</span><span></span></div><ul><li>${esc(p.desc)}${esc(plink(p))}</li></ul>`).join('')}
${cvProjects.map((p) => `<div class="r"><span>${esc(p.name)}</span><span></span></div><div class="s">${esc(p.context)} | ${esc(p.stack)}${plinks(p) ? ' | ' + esc(plinks(p)) : ''}</div>${ul(p.cvBullets || p.bullets)}`).join('')}

<h2>Education</h2>
<div class="r"><span>${esc(P.education.degree)}, ${esc(P.education.school)}</span><span>${esc(P.education.dates)}</span></div>
<p>${esc(P.education.detail)}</p>

<h2>Leadership</h2>${ul(P.leadership.slice(0, 2))}
<h2>Awards and Certifications</h2>${ul(cvAwards)}
</body></html>`;
writeFileSync(OUT + '.html', html);

// Prefer Playwright's headless shell; fall back to an installed Chrome.
const pw = path.join(homedir(), 'Library/Caches/ms-playwright');
const shells = (existsSync(pw) ? readdirSync(pw) : []).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse()
  .flatMap((d) => readdirSync(path.join(pw, d)).map((s) => path.join(pw, d, s, 'chrome-headless-shell'))).filter(existsSync);
const chrome = process.env.CHROME || shells[0] || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${OUT}.pdf`, 'file://' + OUT + '.html'], { stdio: 'ignore' });

/* ---------------- DOCX ---------------- */
const FONT = 'Calibri';
const run = (text, o = {}) => new D.TextRun({ text, font: FONT, size: o.size || 20, bold: o.bold, italics: o.italics });
const para = (children, o = {}) => new D.Paragraph({ children: Array.isArray(children) ? children : [children], spacing: { after: o.after ?? 40 }, ...o.p });
const heading = (t) => new D.Paragraph({
  children: [run(t.toUpperCase(), { bold: true, size: 22 })],
  spacing: { before: 160, after: 60 },
  border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: '111111', space: 1 } }
});
const bullet = (t) => new D.Paragraph({ children: [run(t)], bullet: { level: 0 }, spacing: { after: 30 } });
const rowLine = (left, right) => new D.Paragraph({
  children: [run(left, { bold: true }), ...(right ? [new D.TextRun({ text: '\t' + right, font: FONT, size: 20, bold: true })] : [])],
  tabStops: [{ type: D.TabStopType.RIGHT, position: 10200 }], spacing: { after: 20 }
});

const kids = [
  para(run(P.name.toUpperCase(), { bold: true, size: 40 }), { after: 0 }),
  para(run(P.title, { bold: true, size: 23 }), { after: 20 }),
  para(run(`${P.location} | ${P.phone} | ${P.email}`, { size: 19 }), { after: 0 }),
  para(run(`${host(P.linkedin)} | ${host(P.github)} | ${host(P.website)}`, { size: 19 })),
  heading('Professional Summary'), para(run(P.summary)),
  heading('Technical Skills'),
  ...cvSkills.map((s) => para([run(s.group + ': ', { bold: true }), run(s.items.join(', '))], { after: 20 })),
  heading('Professional Experience'),
  ...P.experience.flatMap((e) => [
    rowLine(e.role, e.dates), para(run(`${e.company}, ${e.location}`, { italics: true })),
    ...e.bullets.map(bullet),
    para([run('Nerdberry client projects (company work as an employee, not freelance; private repositories): ', { bold: true }), run(clientNames.join(', ') + '.')])
  ]),
  heading('Projects'),
  ...products.flatMap((p) => [rowLine(`${p.name} (${p.kind})`), bullet(`${p.desc}${plink(p)}`)]),
  ...cvProjects.flatMap((p) => [rowLine(p.name), para(run(`${p.context} | ${p.stack}${plinks(p) ? ' | ' + plinks(p) : ''}`, { italics: true })), ...(p.cvBullets || p.bullets).map(bullet)]),
  heading('Education'),
  rowLine(`${P.education.degree}, ${P.education.school}`, P.education.dates), para(run(P.education.detail)),
  heading('Leadership'), ...P.leadership.slice(0, 2).map(bullet),
  heading('Awards and Certifications'), ...cvAwards.map(bullet)
];
const doc = new D.Document({
  creator: P.name, title: `${P.name} CV`,
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 794, bottom: 794, left: 850, right: 850 } } }, children: kids }]
});
writeFileSync(OUT + '.docx', await D.Packer.toBuffer(doc));
console.log('built', path.relative(root, OUT) + '.{html,pdf,docx}', stats.updated ? `(stats ${stats.updated})` : '');
