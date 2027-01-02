// Pure HTML renderers shared by the browser (main.js) and the build step
// (scripts/build-site.mjs), so crawlers and AI engines get the full content
// in the HTML source without running JavaScript.
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const host = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export function prepare(P, S) {
  S = { repos: {}, ...S };
  P.clients ||= [];
  S.liveSites = P.clients.filter((c) => c.url).length;
  S.ownProjects = P.products.length + P.projects.length + (P.lab || []).length;
  const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => (S[k] ?? '').toLocaleString('en-US'));
  const prCount = (c) => S.repos?.[c.repo] || 0;
  const clients = [...P.clients].sort((a, b) => prCount(b) - prCount(a));
  // 3D gallery: company sites when they are enabled, otherwise my own projects
  const live = clients.filter((c) => c.shot && c.url);
  const showcase = live.length
    ? live.map((c) => ({ name: c.name, meta: 'Company project at Nerdberry · ' + c.sector + (prCount(c) ? ` · ${prCount(c)} PRs merged` : ''), note: c.note, url: c.url, shot: `assets/shots/${c.shot}.webp` }))
    : [...P.products, ...P.projects].filter((p) => p.showcase && p.shot).map((p) => ({ ...p.showcase, meta: p.kind || p.context.split(' · ')[0], url: p.url || p.links[0].url, shot: p.shot }));
  return { P, S, fill, prCount, clients, showcase };
}

const codeArt = {
  'Local YouTube Viewer': `<span><i>$</i> code --install-extension local-youtube-viewer</span><span><b>›</b> Local YouTube: Open Viewer</span><span><b>›</b> paste link → native WebKit window</span><span><i>✓</i> AAC · VP9 · Opus via macOS</span>`,
  'Meeting Notes Assistant': `<span><i>manifest_version</i>: 3</span><span><b>›</b> Google Meet captions captured</span><span><b>›</b> summary · decisions · action items</span><span><i>✓</i> on-device AI or rule-based fallback</span>`
};

export function renderAll(ctx) {
  const { P, S, fill, prCount, clients } = ctx;
  const out = {};
  out.summary = esc(fill(P.summary));
  if (clients.length) out.updated = esc(S.updated || 'recently');

  if (clients.length) out.clientGrid = clients.map((c) => {
    const n = prCount(c);
    const tag = c.url ? 'a' : 'div';
    const attrs = c.url ? `href="${c.url}" target="_blank" rel="noopener"` : '';
    const shot = c.shot
      ? `<div class="shot"><img src="assets/shots/${c.shot}.webp" alt="${esc(c.name)} website screenshot" loading="lazy" width="1200" height="750"></div>`
      : `<div class="shot ph">${esc(c.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3))}</div>`;
    return `<${tag} class="card tilt ${c.url ? '' : 'private'}" ${attrs}>
    ${shot}${n ? `<span class="pr">${n} PRs merged</span>` : ''}
    <div class="body"><div class="co">Company project · Nerdberry</div><h3>${esc(c.name)}<span class="arrow">${c.url ? '↗' : ''}</span></h3>
    <div class="sector">${esc(c.sector)}${c.url ? ' · ' + esc(host(c.url)) : ' · private / staging'}</div>
    <p>${esc(c.note)}</p></div></${tag}>`;
  }).join('');

  out.prodList = P.products.map((p) => `
  <article class="prod reveal">
    ${p.shot ? `<div class="pv"><img src="${p.shot}" alt="${esc(p.name)} screenshot" loading="lazy"></div>` : `<div class="pv code">${codeArt[p.name] || ''}</div>`}
    <div><span class="kind">${esc(p.kind)}</span><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
      <div class="links">${p.url ? `<a class="btn sm" href="${p.url}" target="_blank" rel="noopener">${esc(p.urlLabel || 'Live site')} ↗</a>` : ''}
      ${p.repo ? `<a class="btn sm ghost" href="${p.repo}" target="_blank" rel="noopener">Source on GitHub</a>` : ''}
      ${p.status ? `<span class="chip">${esc(p.status)}</span>` : ''}</div></div>
  </article>`).join('');

  out.labList = (P.lab || []).map((p) => `
  <article class="proj reveal"><span class="ctx">${esc(p.context)}</span><h3>${esc(p.name)}</h3>
  <div class="stack">${esc(p.stack)}</div><p>${esc(p.desc)}</p></article>`).join('');

  out.expList = P.experience.map((e) => `
  <div class="job reveal"><div class="when"><b>${esc(e.company)}</b>${esc(e.dates)}<br>${esc(e.location)}</div>
  <div><h3>${esc(e.role)}</h3><ul>${e.bullets.map((b) => `<li>${esc(fill(b))}</li>`).join('')}</ul>${e.note ? `<p class="muted" style="margin-top:14px;font-size:14px">${esc(e.note)}</p>` : ''}</div></div>`).join('') +
    `<div class="job reveal"><div class="when"><b>Yarmouk University</b>${esc(P.education.dates)}</div>
  <div><h3>${esc(P.education.degree)}</h3><ul><li>${esc(P.education.detail)}</li>${P.leadership.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div></div>`;

  out.projList = P.projects.map((p) => `
  <article class="proj reveal">${p.shot ? `<img src="${p.shot}" alt="${esc(p.name)} screenshot" loading="lazy" style="border-radius:14px;margin-bottom:18px;aspect-ratio:16/10;object-fit:cover;object-position:top;width:100%">` : ''}<span class="ctx">${esc(p.context)}</span><h3>${esc(p.name)}</h3>
  <div class="stack">${esc(p.stack)}</div>${p.bullets.map((b) => `<p>${esc(b)}</p>`).join('')}${(p.links || []).length ? `<div class="links" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">${p.links.map((l, i) => `<a class="btn sm ${i ? 'ghost' : ''}" href="${l.url}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div>` : ''}</article>`).join('');

  out.awardList = P.awards.map((a) => { const i = a.indexOf(':'); if (i < 0) return `<li class="reveal"><b>${esc(a.replace(/\.$/, ''))}</b></li>`; return `<li class="reveal"><b>${esc(a.slice(0, i))}</b><span>${esc(a.slice(i + 1).trim())}</span></li>`; }).join('');

  out.awardList += (P.credentials || []).map((c) => `<li class="reveal"><b>${esc(c.name)} · ${esc(c.issuer)}</b><span>Issued ${esc(c.date)} · <a href="${c.url}" target="_blank" rel="noopener">Verify credential ↗</a></span></li>`).join('');

  const all = P.skills.flatMap((g) => g.items.map((i) => i.replace(/\s*\(.*\)/, '')));
  const half = Math.ceil(all.length / 2);
  const mq = (arr) => { const h = arr.map((s) => `<span>${esc(s)}</span>`).join(''); return h + h; };
  out.mq1 = mq(all.slice(0, half));
  out.mq2 = mq(all.slice(half));
  out.skillGroups = P.skills.map((g) => `<div class="reveal"><h4>${esc(g.group)}</h4><p>${esc(g.items.join(' · '))}</p></div>`).join('');
  return out;
}

// Event gallery (build-time only; data/events.json)
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (d) => { const [y, m] = String(d).split('-'); return m ? `${MON[+m - 1]} ${y}` : y; };
export function renderEvents(E = []) {
  return E.map((e) => `
  <article class="ev reveal"><div class="ev-shots n${Math.min(e.photos.length, 4)}">${e.photos.slice(0, 4).map((p, i) => `<a href="${esc(p.src)}" class="ev-ph" data-w="${p.w}" data-h="${p.h}" aria-label="${esc(p.alt)} (open photo)"><img src="${esc(p.thumb)}" alt="${esc(p.alt)}" width="${Math.round(p.w * 480 / Math.max(p.w, p.h))}" height="${Math.round(p.h * 480 / Math.max(p.w, p.h))}" loading="lazy" decoding="async"></a>`).join('')}${e.photos.length > 4 ? `<span class="ev-more">+${e.photos.length - 4}</span>` : ''}</div>
  <div class="ev-meta"><h3>${esc(e.event)}</h3><p><time datetime="${esc(e.date)}">${fmtDate(e.date)}</time> · ${esc(e.place)}</p></div>${e.photos.slice(4).map((p) => `<a href="${esc(p.src)}" class="ev-ph" hidden data-w="${p.w}" data-h="${p.h}" aria-label="${esc(p.alt)}"></a>`).join('')}</article>`).join('');
}
