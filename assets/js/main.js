import * as THREE from 'three';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 760px)').matches;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const host = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

/* ------------------------------------------------------------------ data */
const [P, S] = await Promise.all([
  fetch('data/profile.json').then((r) => r.json()),
  fetch('data/stats.json').then((r) => r.json()).catch(() => ({ repos: {} }))
]);
const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => (S[k] ?? '').toLocaleString('en-US'));
S.liveSites = P.clients.filter((c) => c.url).length;

$('#summary').textContent = fill(P.summary);
$('#updated').textContent = S.updated || 'recently';
$('#yr').textContent = new Date().getFullYear();

// client grid
const prCount = (c) => S.repos?.[c.repo] || 0;
const clients = [...P.clients].sort((a, b) => prCount(b) - prCount(a));
$('#clientGrid').innerHTML = clients.map((c) => {
  const n = prCount(c);
  const tag = c.url ? 'a' : 'div';
  const attrs = c.url ? `href="${c.url}" target="_blank" rel="noopener"` : '';
  const shot = c.shot
    ? `<div class="shot"><img src="assets/shots/${c.shot}.webp" alt="${esc(c.name)} website screenshot" loading="lazy" width="1200" height="750"></div>`
    : `<div class="shot ph">${esc(c.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3))}</div>`;
  return `<${tag} class="card tilt ${c.url ? '' : 'private'}" ${attrs}>
    ${shot}${n ? `<span class="pr">${n} PRs merged</span>` : ''}
    <div class="body"><h3>${esc(c.name)}<span class="arrow">${c.url ? '↗' : ''}</span></h3>
    <div class="sector">${esc(c.sector)}${c.url ? ' · ' + esc(host(c.url)) : ' · private / staging'}</div>
    <p>${esc(c.note)}</p></div></${tag}>`;
}).join('');

// products
const codeArt = {
  'Local YouTube Viewer': `<span><i>$</i> code --install-extension local-youtube-viewer</span><span><b>›</b> Local YouTube: Open Viewer</span><span><b>›</b> paste link → native WebKit window</span><span><i>✓</i> AAC · VP9 · Opus via macOS</span>`,
  'Meeting Notes Assistant': `<span><i>manifest_version</i>: 3</span><span><b>›</b> Google Meet captions captured</span><span><b>›</b> summary · decisions · action items</span><span><i>✓</i> on-device AI or rule-based fallback</span>`
};
$('#prodList').innerHTML = P.products.map((p) => `
  <article class="prod reveal">
    ${p.shot ? `<div class="pv"><img src="${p.shot}" alt="${esc(p.name)} screenshot" loading="lazy"></div>` : `<div class="pv code">${codeArt[p.name] || ''}</div>`}
    <div><span class="kind">${esc(p.kind)}</span><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
      <div class="links">${p.url ? `<a class="btn sm" href="${p.url}" target="_blank" rel="noopener">${esc(p.urlLabel || 'Live site')} ↗</a>` : ''}
      ${p.repo ? `<a class="btn sm ghost" href="${p.repo}" target="_blank" rel="noopener">Source on GitHub</a>` : ''}
      ${p.status ? `<span class="chip">${esc(p.status)}</span>` : ''}</div></div>
  </article>`).join('');

$('#labList').innerHTML = (P.lab || []).map((p) => `
  <article class="proj reveal"><span class="ctx">${esc(p.context)}</span><h3>${esc(p.name)}</h3>
  <div class="stack">${esc(p.stack)}</div><p>${esc(p.desc)}</p></article>`).join('');

// experience
$('#expList').innerHTML = P.experience.map((e) => `
  <div class="job reveal"><div class="when"><b>${esc(e.company)}</b>${esc(e.dates)}<br>${esc(e.location)}</div>
  <div><h3>${esc(e.role)}</h3><ul>${e.bullets.map((b) => `<li>${esc(fill(b))}</li>`).join('')}</ul></div></div>`).join('') +
  `<div class="job reveal"><div class="when"><b>Yarmouk University</b>${esc(P.education.dates)}</div>
  <div><h3>${esc(P.education.degree)}</h3><ul><li>${esc(P.education.detail)}</li>${P.leadership.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div></div>`;

// projects
$('#projList').innerHTML = P.projects.map((p) => `
  <article class="proj reveal"><span class="ctx">${esc(p.context)}</span><h3>${esc(p.name)}</h3>
  <div class="stack">${esc(p.stack)}</div>${p.bullets.map((b) => `<p>${esc(b)}</p>`).join('')}${(p.links||[]).length ? `<div class="links" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">${p.links.map((l, i) => `<a class="btn sm ${i ? 'ghost' : ''}" href="${l.url}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div>` : ''}</article>`).join('');

// skills
const all = P.skills.flatMap((g) => g.items.map((i) => i.replace(/\s*\(.*\)/, '')));
const half = Math.ceil(all.length / 2);
const mq = (arr) => { const h = arr.map((s) => `<span>${esc(s)}</span>`).join(''); return h + h; };
$('#mq1').innerHTML = mq(all.slice(0, half));
$('#mq2').innerHTML = mq(all.slice(half));
$('#skillGroups').innerHTML = P.skills.map((g) => `<div class="reveal"><h4>${esc(g.group)}</h4><p>${esc(g.items.join(' · '))}</p></div>`).join('');

// mobile menu
const burger = $('#burger');
addEventListener('keydown', (e) => { if (e.key === 'Escape') { document.documentElement.classList.remove('menu-open'); burger?.setAttribute('aria-expanded', 'false'); } });
burger?.addEventListener('click', () => {
  const open = document.documentElement.classList.toggle('menu-open');
  burger.setAttribute('aria-expanded', open);
});
document.querySelectorAll('#mmenu a').forEach((a) => a.addEventListener('click', () => { document.documentElement.classList.remove('menu-open'); burger?.setAttribute('aria-expanded', 'false'); }));

/* ------------------------------------------------------------------ three.js */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
const DPR = Math.min(devicePixelRatio, isMobile ? 1.5 : 2);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 0, 14);

// Particles that morph: sphere -> torus knot -> wave field -> galaxy
const COUNT = isMobile ? 7000 : 16000;
const shapes = [new Float32Array(COUNT * 3), new Float32Array(COUNT * 3), new Float32Array(COUNT * 3), new Float32Array(COUNT * 3)];
const rnd = new Float32Array(COUNT);
for (let i = 0; i < COUNT; i++) {
  const k = i * 3; rnd[i] = Math.random();
  // sphere (fibonacci)
  const y = 1 - (i / (COUNT - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
  const R = 4.2 + (Math.random() - 0.5) * 0.25;
  shapes[0].set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], k);
  // torus knot (p=2,q=3)
  const t = (i / COUNT) * Math.PI * 2 * 1, p = 2, q = 3, tt = t * 1;
  const tr = 2.6 + Math.cos(q * tt) * 1.1;
  const jx = (Math.random() - 0.5) * 0.55, jy = (Math.random() - 0.5) * 0.55, jz = (Math.random() - 0.5) * 0.55;
  shapes[1].set([tr * Math.cos(p * tt) + jx, tr * Math.sin(p * tt) + jy, Math.sin(q * tt) * 1.4 + jz], k);
  // wave field
  const gx = (i % 160) / 160 - 0.5, gz = Math.floor(i / 160) / (COUNT / 160) - 0.5;
  shapes[2].set([gx * 26, Math.sin(gx * 9) * 0.9 + Math.cos(gz * 7) * 0.9 - 2.5, gz * 26], k);
  // galaxy
  const arm = i % 3, d = Math.pow(Math.random(), 1.6) * 7.5, a = d * 0.9 + (arm / 3) * Math.PI * 2;
  shapes[3].set([Math.cos(a) * d + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.5 * (1.2 - d / 7.5), Math.sin(a) * d + (Math.random() - 0.5) * 0.6], k);
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
pGeo.setAttribute('aB', new THREE.BufferAttribute(shapes[1], 3));
pGeo.setAttribute('aC', new THREE.BufferAttribute(shapes[2], 3));
pGeo.setAttribute('aD', new THREE.BufferAttribute(shapes[3], 3));
pGeo.setAttribute('aR', new THREE.BufferAttribute(rnd, 1));
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, uMorph: { value: 0 }, uOpacity: { value: 1 }, uPx: { value: DPR }, uMouse: { value: new THREE.Vector2() } },
  vertexShader: `
    attribute vec3 aB; attribute vec3 aC; attribute vec3 aD; attribute float aR;
    uniform float uTime, uMorph, uPx; uniform vec2 uMouse; varying float vR; varying float vD;
    void main(){
      float m = uMorph;
      vec3 p = mix(position, aB, smoothstep(0.,1.,clamp(m,0.,1.)));
      p = mix(p, aC, smoothstep(0.,1.,clamp(m-1.,0.,1.)));
      p = mix(p, aD, smoothstep(0.,1.,clamp(m-2.,0.,1.)));
      p += 0.08 * vec3(sin(uTime*.9 + aR*40.), cos(uTime*.7 + aR*30.), sin(uTime*.5 + aR*20.));
      vec4 mv = modelViewMatrix * vec4(p,1.);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = (1.4 + aR*2.2) * uPx * (12. / -mv.z);
      vR = aR; vD = -mv.z;
    }`,
  fragmentShader: `
    uniform float uOpacity; varying float vR; varying float vD;
    void main(){
      float d = length(gl_PointCoord - .5); if(d > .5) discard;
      vec3 lime = vec3(.78,1.,.24), vio = vec3(.49,.36,1.), wht = vec3(.95);
      vec3 c = mix(vio, lime, smoothstep(.55,1.,vR)); c = mix(c, wht, step(.97, vR));
      float a = smoothstep(.5,.0,d) * uOpacity * (.35 + vR*.65) * clamp(22./vD,0.,1.);
      gl_FragColor = vec4(c, a);
    }`
});
const points = new THREE.Points(pGeo, pMat);
scene.add(points);

// Helix gallery of client screenshots
const helixItems = clients.filter((c) => c.shot && c.url);
const helix = new THREE.Group(); scene.add(helix);
const loader = new THREE.TextureLoader();
const N = helixItems.length, STEP = (Math.PI * 2) / 7, DY = isMobile ? 1.0 : 1.15, RAD = isMobile ? 3.6 : 6;
const PW = isMobile ? 3.3 : 4.2, PH = PW * 0.625;
const planeGeo = new THREE.PlaneGeometry(PW, PH, 1, 1);
const planes = helixItems.map((c, i) => {
  const tex = loader.load(`assets/shots/${c.shot}.webp`);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const m = new THREE.Mesh(planeGeo, mat);
  const a = i * STEP;
  m.position.set(Math.sin(a) * RAD, -i * DY, Math.cos(a) * RAD);
  m.rotation.y = a;
  // glowing frame
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(planeGeo), new THREE.LineBasicMaterial({ color: 0xc8ff3d, transparent: true, opacity: 0 }));
  m.add(frame); m.userData.frame = frame;
  helix.add(m); return m;
});

/* ------------------------------------------------------------------ scroll state */
const work = $('#work');
const card = { idx: $('#wcIdx'), name: $('#wcName'), meta: $('#wcMeta'), note: $('#wcNote'), link: $('#wcLink'), bar: $('#wcBar') };
let lastActive = -1;
function setCard(i) {
  if (i === lastActive || !helixItems[i]) return; lastActive = i;
  const c = helixItems[i], n = prCount(c);
  card.idx.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
  card.name.textContent = c.name;
  card.meta.textContent = c.sector + (n ? ` · ${n} PRs merged` : '');
  card.note.textContent = c.note;
  card.link.href = c.url; card.link.textContent = 'Visit ' + host(c.url) + ' ↗';
  if (window.gsap && !reduce) window.gsap.fromTo('#workCard', { y: 10, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
}
setCard(0);

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mouse = new THREE.Vector2(), mouseT = new THREE.Vector2();
addEventListener('pointermove', (e) => { mouseT.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); });

let morph = 0, helixT = 0, vis = 0;
const clock = new THREE.Clock();
function frame() {
  const t = clock.getElapsedTime();
  const docMax = document.documentElement.scrollHeight - innerHeight;
  const g = clamp(scrollY / docMax);

  // work section progress & visibility
  const r = work.getBoundingClientRect();
  const wp = clamp(-r.top / (r.height - innerHeight));
  const enter = clamp(1 - r.top / innerHeight), exit = clamp(r.bottom / innerHeight);
  const vTarget = Math.min(enter, exit) ** 1.5;
  vis += (vTarget - vis) * 0.12;
  helixT += (wp * (N - 1) - helixT) * 0.09;
  card.bar.style.width = (wp * 100).toFixed(1) + '%';
  setCard(Math.round(clamp(wp * (N - 1), 0, N - 1)));

  // particle morph keyed to page progress
  const mTarget = reduce ? 0 : g * 3.2;
  morph += (mTarget - morph) * 0.05;
  pMat.uniforms.uMorph.value = morph;
  pMat.uniforms.uTime.value = t;
  pMat.uniforms.uOpacity.value = (1 - vis * 0.75) * (0.5 + 0.5 * clamp(1 - scrollY / innerHeight) + 0.3 * clamp((g - 0.9) * 10));
  mouse.lerp(mouseT, 0.05);
  points.rotation.y = t * 0.05 + mouse.x * 0.4 + g * 2.0;
  points.rotation.x = mouse.y * 0.25 + (morph > 1.6 && morph < 2.6 ? 0.25 : 0);

  // helix transform
  helix.visible = vis > 0.01;
  if (helix.visible) {
    helix.rotation.y = -helixT * STEP + mouse.x * 0.15;
    helix.position.y = helixT * DY + (isMobile ? 1.6 : 0);
    helix.position.x = isMobile ? 0 : 2.6;
    planes.forEach((m, i) => {
      const dist = Math.abs(i - helixT);
      const front = clamp(1 - dist / 3.2);
      m.material.opacity = vis * (0.12 + front * 0.88);
      m.userData.frame.material.opacity = vis * clamp(1 - dist) * 0.9;
      const s = 0.82 + clamp(1 - dist) * 0.18; m.scale.setScalar(s);
    });
  }
  camera.position.x += ((isMobile ? 0 : 0) + mouse.x * 0.6 - camera.position.x) * 0.05;
  camera.position.y += (-mouse.y * 0.4 - camera.position.y) * 0.05;
  camera.position.z = isMobile ? 12.5 : 13.5;
  camera.lookAt(isMobile ? 0 : 1.2, 0, 0);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ------------------------------------------------------------------ GSAP + Lenis */
document.documentElement.classList.add('loaded');
const { gsap, ScrollTrigger, Lenis } = window;
if (!gsap || reduce) {
  document.documentElement.classList.add('no-motion');
  document.querySelectorAll('[data-count]').forEach((el) => { el.textContent = (S[el.dataset.count] ?? 0).toLocaleString('en-US') + (el.dataset.count === 'merged' ? '+' : ''); });
} else {
  gsap.registerPlugin(ScrollTrigger);
  if (Lenis) {
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000)); gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href'); if (id.length > 1 && $(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -20, duration: 1.4 }); }
    }));
  }

  // hero split letters
  document.querySelectorAll('.split').forEach((el) => {
    el.innerHTML = [...el.textContent].map((ch) => `<span class="char">${ch}</span>`).join('');
  });
  gsap.from('.mega .char', { yPercent: 115, rotate: 8, duration: 1.2, ease: 'expo.out', stagger: 0.035, delay: 0.25 });
  gsap.to('.hero .reveal', { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.7 });
  gsap.to('.hero .mega', { yPercent: -18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // generic reveals
  gsap.utils.toArray('main > section:not(.hero) .reveal').forEach((el) => {
    gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  // cards: 3D rise in
  ScrollTrigger.batch('.card', {
    start: 'top 92%',
    onEnter: (b) => gsap.fromTo(b, { opacity: 0, y: 60, rotateX: -18, transformPerspective: 900 }, { opacity: 1, y: 0, rotateX: 0, duration: 1, ease: 'power3.out', stagger: 0.08 })
  });

  // counters
  document.querySelectorAll('[data-count]').forEach((el) => {
    const key = el.dataset.count, end = S[key] ?? 0, o = { v: 0 };
    gsap.to(o, { v: end, duration: 2.2, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%' },
      onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('en-US') + (key === 'merged' && o.v >= end ? '+' : ''); } });
  });

  // marquees
  gsap.to('#mq1', { xPercent: -50, ease: 'none', duration: 40, repeat: -1 });
  gsap.fromTo('#mq2', { xPercent: -50 }, { xPercent: 0, ease: 'none', duration: 46, repeat: -1 });
  gsap.to('.marquee', { x: () => (isMobile ? -40 : -120), ease: 'none', scrollTrigger: { trigger: '.skills', scrub: true } });

  // magnetic tilt
  if (!isMobile) {
    document.querySelectorAll('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
        gsap.to(el, { rotateY: x * 10, rotateX: -y * 10, transformPerspective: 900, duration: 0.5, ease: 'power2.out' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { rotateY: 0, rotateX: 0, duration: 0.8, ease: 'elastic.out(1,.5)' }));
    });
    document.querySelectorAll('.proj').forEach((el) => el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - b.left}px`); el.style.setProperty('--my', `${e.clientY - b.top}px`);
    }));
  }
}
