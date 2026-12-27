import * as THREE from 'three';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 760px)').matches;
const $ = (s, r = document) => r.querySelector(s);
import { prepare, renderAll, host } from './render.js';
// Data is inlined by scripts/build-site.mjs (no extra requests); fall back to fetch in raw dev checkouts.
const inline = document.getElementById('site-data');
const [P0, S0] = inline ? JSON.parse(inline.textContent) : await Promise.all([
  fetch('data/profile.json').then((r) => r.json()),
  fetch('data/stats.json').then((r) => r.json()).catch(() => ({ repos: {} }))
]);
const ctx = prepare(P0, S0);
const { P, S, prCount, clients } = ctx;
// Sections are prerendered into the HTML at build time; only render what is empty.
const html = renderAll(ctx);
for (const [id, h] of Object.entries(html)) { const el = document.getElementById(id); if (el && !el.textContent.trim()) el.innerHTML = h; }
$('#yr').textContent = new Date().getFullYear();

// mobile menu
const burger = $('#burger'), mmenu = $('#mmenu'), root = document.documentElement;
function setMenu(open) {
  root.classList.toggle('menu-open', open);
  burger?.setAttribute('aria-expanded', String(open));
  burger?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (mmenu) mmenu.inert = !open;
  window.__lenis?.[open ? 'stop' : 'start']();
}
burger?.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); burger?.focus(); } });
mmenu?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
// event photo lightbox
const lb = $('#lb');
if (lb) {
  const img = $('img', lb), cap = $('figcaption', lb);
  let set = [], idx = 0;
  const show = (i) => { idx = (i + set.length) % set.length; const a = set[idx]; img.src = a.getAttribute('href'); img.alt = cap.textContent = a.getAttribute('aria-label').replace(/ \(open photo\)$/, ''); img.width = +a.dataset.w; img.height = +a.dataset.h; };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('.ev-ph'); if (!a) return;
    e.preventDefault(); set = [...a.closest('.ev').querySelectorAll('.ev-ph')]; show(set.indexOf(a));
    lb.showModal(); window.__lenis?.stop();
  });
  lb.addEventListener('close', () => { window.__lenis?.start(); img.removeAttribute('src'); });
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.closest('.lb-x')) lb.close(); else if (e.target.closest('.lb-p')) show(idx - 1); else if (e.target.closest('.lb-n')) show(idx + 1); });
  lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
  document.querySelectorAll('.ev-more').forEach((m) => m.addEventListener('click', () => m.closest('.ev').querySelectorAll('.ev-ph')[4]?.click()));
}
matchMedia('(min-width: 961px)').addEventListener('change', (e) => e.matches && setMenu(false));

// highlight the section in view in both menus
const navLinks = [...document.querySelectorAll('#menu a, #mmenu .mm-list a')];
const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
  if (!en.isIntersecting) return;
  navLinks.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
['about', 'work', 'products', 'experience', 'projects', 'events', 'contact'].forEach((id) => { const el = document.getElementById(id); el && spy.observe(el); });

/* ------------------------------------------------------------------ three.js */
// let the prerendered page paint first; build the WebGL scene when the main thread is idle
await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 1200 }) : setTimeout(r, 120)));
const canvas = $('#gl');
const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
const DPR = Math.min(devicePixelRatio, isMobile || lowEnd ? 1.5 : 2);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: DPR < 2, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 0, 14);

// Particles that morph: sphere -> torus knot -> wave field -> galaxy
const COUNT = isMobile ? 6000 : lowEnd ? 10000 : 16000;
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
  const mat = new THREE.MeshBasicMaterial({ color: 0x111118, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const m = new THREE.Mesh(planeGeo, mat);
  const a = i * STEP;
  m.position.set(Math.sin(a) * RAD, -i * DY, Math.cos(a) * RAD);
  m.rotation.y = a;
  // glowing frame
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(planeGeo), new THREE.LineBasicMaterial({ color: 0xc8ff3d, transparent: true, opacity: 0 }));
  m.add(frame); m.userData.frame = frame;
  helix.add(m); return m;
});

// screenshots load only when the work section gets close, not on first paint
let texLoaded = false;
function loadTextures() {
  if (texLoaded) return; texLoaded = true;
  planes.forEach((m, i) => loader.load(`assets/shots/${helixItems[i].shot}.webp`, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    m.material.map = tex; m.material.color.set(0xffffff); m.material.needsUpdate = true;
  }));
}
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { loadTextures(); o.disconnect(); } }, { rootMargin: '150% 0px' }).observe($('#work'));

/* ------------------------------------------------------------------ scroll state */
const work = $('#work');
const card = { idx: $('#wcIdx'), name: $('#wcName'), meta: $('#wcMeta'), note: $('#wcNote'), link: $('#wcLink'), bar: $('#wcBar') };
let lastActive = -1;
function setCard(i) {
  if (i === lastActive || !helixItems[i]) return; lastActive = i;
  const c = helixItems[i], n = prCount(c);
  card.idx.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
  card.name.textContent = c.name;
  card.meta.textContent = 'Company project at Nerdberry · ' + c.sector + (n ? ` · ${n} PRs merged` : '');
  card.note.textContent = c.note;
  card.link.href = c.url; card.link.textContent = 'Visit ' + host(c.url) + ' ↗';
  if (window.gsap && !reduce) window.gsap.fromTo('#workCard', { y: 10, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
}
setCard(0);

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mouse = new THREE.Vector2(), mouseT = new THREE.Vector2();
addEventListener('pointermove', (e) => { mouseT.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); }, { passive: true });

// Fit the active screenshot into the free space between the heading and the card.
const pin = $('.work-pin'), wHead = $('.work-head'), wCard = $('#workCard'), wBar = $('.work-progress');
const camZ = isMobile ? 12.5 : 13.5, planeDist = camZ - RAD, halfTan = Math.tan((camera.fov * Math.PI) / 360);
const fit = { x: 0, y: 0, s: 1, look: 0 }, slot = { x: 0, y: 0, s: 1, look: 0 };
function measureSlot() {
  const o = pin.getBoundingClientRect(), h = wHead.getBoundingClientRect(), c = wCard.getBoundingClientRect(), b = wBar.getBoundingClientRect();
  const stacked = c.width > innerWidth * 0.6;
  const x0 = stacked ? 0 : c.right + 16, x1 = innerWidth - (stacked ? 0 : 16);
  const y0 = h.bottom - o.top + 12, y1 = (stacked ? c.top : b.top) - o.top - 12;
  const px = innerHeight / (2 * planeDist * halfTan); // pixels per world unit at the active plane
  slot.look = stacked ? 0 : 1.2;
  slot.x = ((x0 + x1) / 2 - innerWidth / 2) / px + slot.look * (planeDist / camZ);
  slot.y = -((y0 + y1) / 2 - innerHeight / 2) / px;
  slot.s = Math.max(0.3, Math.min(1, ((x1 - x0) * 0.92) / (PW * px), (y1 - y0) / (PH * px)));
}
measureSlot(); Object.assign(fit, slot);
document.fonts?.ready.then(measureSlot);
new ResizeObserver(measureSlot).observe(wCard);

let morph = 0, helixT = 0, vis = 0;
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.25), t = clock.elapsedTime;
  const ease = (rate) => 1 - Math.exp(-dt * rate); // same speed at any frame rate
  const docMax = document.documentElement.scrollHeight - innerHeight;
  const g = clamp(scrollY / docMax);

  // work section progress & visibility
  const r = work.getBoundingClientRect();
  const wp = clamp(-r.top / (r.height - innerHeight));
  const enter = clamp(1 - r.top / (innerHeight * 0.5)), exit = clamp((r.bottom / innerHeight - 0.7) / 0.3); // gone before neighbouring text arrives
  const vTarget = Math.min(enter, exit) ** 1.5;
  vis = Math.min(vTarget, vis + (vTarget - vis) * ease(10)); // fade in softly, never linger over the next section
  helixT += (wp * (N - 1) - helixT) * ease(6);
  card.bar.style.width = (wp * 100).toFixed(1) + '%';
  setCard(Math.round(clamp(wp * (N - 1), 0, N - 1)));

  // particle morph keyed to page progress
  const mTarget = reduce ? 0 : g * 3.2;
  morph += (mTarget - morph) * ease(3);
  pMat.uniforms.uMorph.value = morph;
  pMat.uniforms.uTime.value = t;
  pMat.uniforms.uOpacity.value = (1 - vis * 0.75) * (0.2 + (isMobile || innerHeight < 560 ? 0.3 : 0.7) * clamp(1 - scrollY / innerHeight)); // faint behind body text
  mouse.lerp(mouseT, 0.05);
  points.rotation.y = t * 0.05 + mouse.x * 0.4 + g * 2.0;
  points.rotation.x = mouse.y * 0.25 + (morph > 1.6 && morph < 2.6 ? 0.25 : 0);

  // helix transform
  helix.visible = vis > 0.01;
  if (helix.visible) {
    helix.rotation.y = -helixT * STEP + mouse.x * 0.15;
    helix.position.y = helixT * DY + fit.y;
    helix.position.x = fit.x;
    for (const k in fit) fit[k] += (slot[k] - fit[k]) * ease(8);
    planes.forEach((m, i) => {
      const dist = Math.abs(i - helixT);
      const front = clamp(1 - dist / 3.2);
      m.material.opacity = vis * (0.12 + front * 0.88);
      m.userData.frame.material.opacity = vis * clamp(1 - dist) * 0.9;
      const s = 0.82 + clamp(1 - dist) * 0.18; m.scale.setScalar(s * fit.s);
    });
  }
  camera.position.x += (mouse.x * 0.6 - camera.position.x) * 0.05;
  camera.position.y += (-mouse.y * 0.4 - camera.position.y) * 0.05;
  camera.position.z = camZ;
  camera.lookAt(fit.look, 0, 0);
  renderer.render(scene, camera);
  if (document.hidden) { looping = false; return; }
  requestAnimationFrame(frame);
}
let looping = true;
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !looping) { looping = true; requestAnimationFrame(frame); } });
canvas.classList.add('on');
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 120); });
function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  measureSlot();
}

/* ------------------------------------------------------------------ GSAP + Lenis */
const { gsap, ScrollTrigger, Lenis } = window;
if (!gsap || reduce) {
  document.documentElement.classList.add('no-motion');
  document.querySelectorAll('[data-count]').forEach((el) => { el.textContent = (S[el.dataset.count] ?? 0).toLocaleString('en-US') + (el.dataset.count === 'merged' ? '+' : ''); });
} else {
  gsap.registerPlugin(ScrollTrigger);
  if (Lenis) {
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true }); window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000)); gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href'); if (id.length > 1 && $(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -20, duration: 1.4 }); }
    }));
  }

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
