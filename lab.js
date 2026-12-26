// 活页实验室：不翻书，直接把 src/lessons 里的一张活页跑到一张空白纸页上。
// 只为了看/学——不是正式课堂入口（正式入口还是 index.html 里的课本）。
// 依赖：lesson.create(ctx) 与 LiveLayer 的契约一致，这里给一个「薄壳」代替真正的书和面板。
import * as THREE from 'three';
import books from './src/content/books.json';
import * as ink from './src/live/ink.js';
const mods = import.meta.glob('./src/lessons/*.js');

// ---------- 舞台 ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9e0cd');
const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 100);

// 光：跟主站一个味道（一盏主光 + 一盏补光 + 环境）
scene.add(new THREE.HemisphereLight(0xfff8e8, 0xbfb5a2, 1.15));
const key = new THREE.DirectionalLight(0xfff2dc, 1.5);
key.position.set(1.4, 2.6, 1.8);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
scene.add(key);
const rim = new THREE.DirectionalLight(0xdfe8ff, 0.35);
rim.position.set(-2, 1.2, -1.6);
scene.add(rim);

// 一张空白纸当底
const paperTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#fdfaf1'; g.fillRect(0, 0, 512, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(214,199,168,0.22)');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const paper = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.3), new THREE.MeshLambertMaterial({ map: paperTex }));
paper.rotation.x = -Math.PI / 2;
paper.receiveShadow = true;
scene.add(paper);

const scaler = new THREE.Group();      // 活页的根（缩放用）
scene.add(scaler);
const tagLayer = document.getElementById('tags');

// ---------- 取景（很简化的版本：把模型归一化到 1.7 宽，再按 view 摆机位） ----------
let inst = null, def = null;
const shot = { target: new THREE.Vector3(), dist: 3, yaw: 0, pitch: 0.35 };

function frameLesson() {
  if (!inst) return;
  // 先量原始尺寸（缩放归零、位置归零）
  scaler.scale.setScalar(1);
  scaler.position.set(0, 0, 0);
  scaler.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scaler);
  if (!isFinite(box.min.x) || box.isEmpty()) return;
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  // 活页自己在 create() 里报的尺寸最可信（和主站一样用它定缩放），没有才退回包围盒
  const sz = inst.size || {};
  const bw = sz.w ?? size.x, bd = sz.d ?? size.z, bh = sz.h ?? Math.max(size.y, 0.01);
  const s = 2.3 / Math.max(bw, bd, 0.001);
  scaler.scale.setScalar(s);
  // 活页按惯例以原点为中心搭；确实偏出去很多（包围盒中心离原点超过自己一半宽）才挪
  const off = Math.hypot(c.x, c.z) > Math.max(bw, bd) * 0.5 ? -1 : 0;
  scaler.position.set(off ? -c.x * s : 0, 0, off ? -c.z * s : 0);
  scaler.updateMatrixWorld(true);

  const v = def.view || {};
  shot.yaw = THREE.MathUtils.degToRad(v.azim ?? 0);
  shot.pitch = THREE.MathUtils.degToRad(v.elev ?? 26);
  shot.target.set(0, bh * s * (v.lookY ?? 0.35), 0);
  const radius = Math.max(bw, bd, bh) * s * 0.5;
  shot.dist = (radius / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * (v.margin ?? 1.2) * 1.02;
  applyCamera();
}

function applyCamera() {
  const d = shot.dist;
  const y = Math.sin(shot.pitch) * d, h = Math.cos(shot.pitch) * d;
  camera.position.set(shot.target.x + Math.sin(shot.yaw) * h, shot.target.y + y, shot.target.z + Math.cos(shot.yaw) * h);
  camera.lookAt(shot.target);
}

// ---------- 手搓一点转视角 ----------
let drag = null;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointerup', (e) => { drag = null; canvas.releasePointerCapture?.(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  shot.yaw -= (e.clientX - drag.x) * 0.006;
  shot.pitch = Math.max(-0.15, Math.min(1.35, shot.pitch + (e.clientY - drag.y) * 0.005));
  drag = { x: e.clientX, y: e.clientY };
  applyCamera();
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  shot.dist = Math.max(0.4, Math.min(24, shot.dist * (1 + Math.sign(e.deltaY) * 0.12)));
  applyCamera();
}, { passive: false });

// ---------- 3D 标签：跟主站的 tag3d 同一个写法（at / loc / text / remove） ----------
const tags = [];
function makeTag(text, cls) {
  const el = document.createElement('div');
  el.className = 'tag3d ' + (cls || '');
  el.innerHTML = text || '';
  tagLayer.append(el);
  const t = {
    el, pos: new THREE.Vector3(), obj: null, offset: new THREE.Vector3(), visible: true,
    at(x, y, z) { if (x && x.isVector3) this.pos.copy(x); else this.pos.set(x, y, z); return this; },
    loc(obj, x, y, z) { this.obj = obj; this.offset.set(x, y, z); return this; },
    text(s) { if (el._t !== s) { el.innerHTML = s; el._t = s; } return this; },
    show(v = true) { this.visible = v; return this; },
    hide() { this.visible = false; return this; },
    remove() { el.remove(); const i = tags.indexOf(this); if (i >= 0) tags.splice(i, 1); },
  };
  tags.push(t);
  return t;
}
const _tv = new THREE.Vector3();
function projectTags() {
  const r = canvas.getBoundingClientRect();
  for (const t of tags) {
    _tv.copy(t.obj ? (t.obj.localToWorld(t.offset.clone())) : t.pos);
    _tv.project(camera);
    const on = t.visible && _tv.z < 1 && Math.abs(_tv.x) < 1.3 && Math.abs(_tv.y) < 1.3;
    t.el.style.display = on ? '' : 'none';
    if (!on) continue;
    t.el.style.left = `${(_tv.x * 0.5 + 0.5) * r.width}px`;
    t.el.style.top = `${(-_tv.y * 0.5 + 0.5) * r.height}px`;
  }
}
const pBody = document.getElementById('p-body');
const pData = document.getElementById('p-data');
const pDataWrap = document.getElementById('p-data-wrap');
const pNeed = document.getElementById('p-need');
const pAsk = document.getElementById('p-ask');
const panelEl = document.getElementById('panel');
const errEl = document.getElementById('err');

const baseUi = {
  el: panelEl,
  controls: pBody,
  data: pData,
  notes: document.getElementById('p-notes'),
  step: 0,
  prediction: null,
  now: null,
  need(msg) { pNeed.innerHTML = msg || ''; pNeed.style.display = msg ? '' : 'none'; },
  status(msg) { this.need(msg); },
  unlock() { this.need('都做完了（这里是实验室，没有「对照课本」那一页）'); },
  relock() {},
  go(n) { this.step = n ?? this.step; pBody.scrollTop = 0; },
  aim() {},
  reframe: () => frameLesson(),
};
// 297 张活页各写各的，面板 API 的花样很多（observePrediction、dropzone…）。
// 没实现的就回一个空函数，先别让整张课崩掉——真跑不起来会落在 errEl 里。
const fakeUi = new Proxy(baseUi, {
  get(t, p) {
    if (p in t) return t[p];
    if (typeof p === 'string' && p !== 'then') return () => {};
    return undefined;
  },
});

// 活页在 create 里用到的 ctx：跟 LiveLayer 的同名，但只做最小实现
function makeCtx() {
  const base = {
    THREE, scene,
    camera,
    root: scaler,
    world: false,
    mode: 'panel',
    spot: null,
    ui: null,
    ink,
    tag: (text2, cls, onClick) => {
      const t = makeTag(text2, cls);
      if (onClick) t.el.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
      return t;
    },
    prewarm() {},
    look: () => {},
    lookFrom: () => {},
    reframe: () => frameLesson(),
    aim: (dir) => { shot.yaw = Math.atan2(dir[0], dir[2]); shot.pitch = Math.asin(Math.max(-1, Math.min(1, dir[1]))); applyCamera(); },
    back: () => {},
  };
  return new Proxy(base, {
    get(t, p) {
      if (p in t) return t[p];
      if (typeof p === 'string' && p !== 'then') return () => {};
      return undefined;
    },
  });
}

function clearLesson() {
  if (!inst) return;
  try { inst.dispose?.(); } catch { /* 有的课没写 dispose */ }
  scaler.clear();
  scaler.scale.setScalar(1);
  scaler.position.set(0, 0, 0);
  tagLayer.innerHTML = '';
  tags.length = 0;
  inst = null; def = null;
}

async function loadLesson(id, meta) {
  clearLesson();
  lastError = null;
  errEl.style.display = 'none';
  pBody.innerHTML = '';
  pData.innerHTML = '';
  pDataWrap.hidden = false;
  pNeed.textContent = '';
  panelEl.classList.add('on');
  document.getElementById('empty').style.display = 'none';
  document.getElementById('h-title').textContent = meta?.title || id;
  document.getElementById('h-meta').textContent = [meta?.bookTitle, meta?.fig, meta?.sec, id].filter(Boolean).join(' · ');
  pAsk.innerHTML = '正在打开…';

  const load = mods[`./src/lessons/${id}.js`];
  if (!load) { fail('没有这个活页文件：' + id); return; }
  try {
    def = (await load()).default;
    inst = def.create(makeCtx());
    scaler.add(inst.group);
    pAsk.innerHTML = def.ask || '';
    pAsk.style.display = def.ask ? '' : 'none';
    frameLesson();
    if (inst.mount) inst.mount(fakeUi);
  } catch (err) {
    fail(err?.message || String(err));
    throw err;
  }
}

let lastError = null;

function fail(msg) {
  lastError = msg;
  errEl.style.display = 'block';
  errEl.textContent = '这张活页跑不起来：\n' + msg + '\n\n（多半是它要靠课本页图、World 地球或专用器材上下文，去官网看它的成品吧）';
  pAsk.textContent = '';
}

// ---------- 清单 ----------
const byId = new Map();
for (const [bk, b] of Object.entries(books)) {
  for (const [id, l] of Object.entries(b.lessons || {})) {
    byId.set(id, { title: l.title, fig: l.fig, sec: l.sec, bookTitle: b.title, bookKey: bk });
  }
}
const allIds = Object.keys(mods).map((p) => p.replace('./src/lessons/', '').replace(/\.js$/, ''))
  .filter((id) => id !== 'index');

const listEl = document.getElementById('books');
const qEl = document.getElementById('q');
document.getElementById('count').textContent = `共 ${allIds.length} 张 · 已登记 ${byId.size} 张`;
let curBtn = null, curId = null;

function renderList(kw = '') {
  const k = kw.trim().toLowerCase();
  const groups = new Map();     // 册 → [{id, meta}]
  for (const id of allIds) {
    const m = byId.get(id);
    const hit = !k || id.toLowerCase().includes(k) || (m && `${m.title} ${m.sec} ${m.fig} ${m.bookTitle}`.toLowerCase().includes(k));
    if (!hit) continue;
    const g = m?.bookTitle || '未登记（不在任何一册里）';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push({ id, m });
  }
  listEl.innerHTML = '';
  for (const [g, arr] of [...groups].sort((a, b) => a[0].localeCompare(b[0], 'zh'))) {
    listEl.append(Object.assign(document.createElement('div'), { className: 'bk', textContent: `${g} · ${arr.length}` }));
    for (const { id, m } of arr) {
      const b = document.createElement('button');
      b.className = 'ls';
      b.innerHTML = `${m?.title || id}<small>${m?.fig || id}</small>`;
      b.onclick = () => { curBtn?.classList.remove('on'); b.classList.add('on'); curBtn = b; curId = id; loadLesson(id, m).catch(() => b.classList.add('bad')); };
      listEl.append(b);
    }
  }
  if (!groups.size) listEl.innerHTML = '<div class="bk">没搜到</div>';
}
qEl.addEventListener('input', () => renderList(qEl.value));
renderList();

// ---------- 按钮 / 循环 ----------
document.getElementById('b-reset').onclick = () => {
  if (!curId) return;
  loadLesson(curId, byId.get(curId)).catch(() => {});
};
document.getElementById('b-frame').onclick = () => frameLesson();

function resize() {
  const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);
resize();

let last = performance.now();
function tick() {
  const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t;
  if (inst?.update) { try { inst.update(dt); } catch (e) { console.error(e); fail(e?.message || String(e)); inst = null; } }
  projectTags();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();

// 给自己留个后门：控制台里 __lab.load('reboil') 直接换一张
window.__lab = { load: loadLesson, byId, mods, frame: frameLesson, get lastError() { return lastError; } };
