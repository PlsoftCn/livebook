// 数学 九年级上册（沪教版·五四学制）27.2 二次函数的图像与性质 —— 图 27.2-1、27.2-2（课本第 5–7 页）。
// 课本用「列表—描点—连线」画出 y = x²，再比较 y = x²、½x²、2x² 的开口大小。
// 这里把那张网格图立到书页上当一块小黑板，先能把课本那三步动画演一遍，再拉 a 看开口怎么变：
//   ▶ 课本三步：表 27.1 一格一格填好 → 点一个一个落下来 → 曲线从左往右连起来；
//   拉 a：开口变大变小；a 变号（点按钮）曲线连续翻到下面，经过 a = 0 那一瞬退化成直线；
//   拉 b、c：对称轴左右挪、整条上下平移（27.3 的内容，这里当进阶）。
// 灰虚线始终是 y = x²，上一条曲线留一道淡红虚线，变化看得见。
import * as THREE from 'three';
import { clamp, easeOut } from './kit/sheet.js';
import { slider, readout, buttons, note, goals, table, h } from './kit/ui.js';

// ---- 黑板的尺寸与画布：板宽 0.42 m、高 0.26 m（立在对开页上） ----
const W = 0.42, H = 0.26;
const CW = 1200, CH = 744;
const XMIN = -3.4, XMAX = 3.4, YMIN = -4, YMAX = 6.5;
const PX0 = 62, PX1 = 1138, PY0 = 118, PY1 = 704;
const UX = (PX1 - PX0) / (XMAX - XMIN), UY = (PY1 - PY0) / (YMAX - YMIN);
const sx = (x) => PX0 + (x - XMIN) * UX;
const sy = (y) => PY1 - (y - YMIN) * UY;

const INK = '#3c4250', C_A = '#cf3f2f', C_B = '#2f6fd0', C_C = '#1f8f57', C_CURVE = '#e8552f', C_SYM = '#2f9e8f';
const fnum = (v) => { const r = Math.round(v * 100) / 100; return (Math.abs(r) < 1e-9 ? '0' : String(r)).replace('-', '−'); };
const DOTX = [-3, -2, -1, 0, 1, 2, 3];      // 描点用的 x（都是整数，跟滑杆的整数档一致）
const T_LIST = 0.26, T_DOT = 0.14, T_CURVE = 1.1;   // 课本三步的节拍（秒）

/** 板上那一行表达式：y = ax² + bx + c，a/b/c 各用一种颜色，和面板里的滑杆对得上 */
function eqParts(a, b, c) {
  const P = [{ t: 'y', c: INK }, { t: ' = ', c: INK }];
  if (Math.abs(a) < 1e-9) P.push({ t: '0', c: C_A });
  else {
    const pre = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : fnum(a);
    if (pre) P.push({ t: pre, c: C_A });
    P.push({ t: 'x²', c: Math.abs(a) === 1 ? C_A : INK });
  }
  if (Math.abs(b) > 1e-9) { P.push({ t: b > 0 ? ' + ' : ' − ', c: INK }); P.push({ t: fnum(Math.abs(b)), c: C_B }); P.push({ t: 'x', c: C_B }); }
  if (Math.abs(c) > 1e-9) { P.push({ t: c > 0 ? ' + ' : ' − ', c: INK }); P.push({ t: fnum(Math.abs(c)), c: C_C }); }
  return P;
}

export default {
  id: 'ercihs',
  fig: '图27.2-1',
  title: '二次函数的图像与性质',
  flow: 'explore',
  ask: '课本用列表、描点、连线画出了 <i>y</i> = <i>x</i>² 的图像。<br>那么 <i>y</i> = <i>ax</i>² 的图像是什么形状？<i>a</i> 一变，开口怎么变？',
  need: '点「▶ 课本三步」看课本是怎么画出来的；再拉 a，看开口怎么变。',
  conclusion: {
    page: 11, rect: [332, 400, 500, 582],
    crops: [{ page: 11, rect: [332, 400, 500, 582] }, { page: 11, rect: [48, 300, 320, 560] }, { page: 13, rect: [210, 60, 500, 300] }],
    quote: '一般地，二次函数 y = ax² + bx + c 的图像是抛物线，称为抛物线 y = ax² + bx + c．当 a＞0 时，y = ax² 的图像与性质如下：开口向上，无限延伸，对称轴是 y 轴，顶点是原点，它是抛物线的最低点．在对称轴左侧，图像下降；在对称轴右侧，图像上升．a 越大，抛物线的开口越小．',
    why: '把 <i>y</i> = <i>ax</i>² + <i>bx</i> + <i>c</i> 配方：<i>y</i> = <i>a</i>(<i>x</i> + <i>b</i>/(2<i>a</i>))² + (4<i>ac</i> − <i>b</i>²)/(4<i>a</i>)。<br><br>所以图像总是一条抛物线，形状只由 |<i>a</i>| 定：<i>a</i> &gt; 0 开口向上、<i>a</i> &lt; 0 开口向下，|<i>a</i>| 越大开口越小。<br>对称轴是 <i>x</i> = −<i>b</i>/(2<i>a</i>)，顶点在 (−<i>b</i>/(2<i>a</i>), (4<i>ac</i> − <i>b</i>²)/(4<i>a</i>))。<i>b</i> = 0 时对称轴就是 <i>y</i> 轴，顶点落在 <i>y</i> 轴上；<i>c</i> 是 <i>x</i> = 0 时的函数值，也就是图像与 <i>y</i> 轴交点的纵坐标，<i>c</i> 变只让整条曲线上下平移。<br><br>课本里的 <i>y</i> = <i>x</i>²（<i>a</i> = 1、<i>b</i> = 0、<i>c</i> = 0）是这张图的特例：顶点在原点 O，对称轴是 <i>y</i> 轴，开口向上。',
    src: '课本 · 27.2 二次函数的图像与性质（第 5–7 页）；图 27.2-1 画的是 y = x²，图 27.2-2 比较 y = x²、y = ½x²、y = 2x² 的开口',
  },

  create({ aim }) {
    const root = new THREE.Group();
    const S = { a: 1, b: 0, c: 0 };                 // 面板上的状态：整数
    const V = { a: 1, b: 0, c: 0 };                 // 板上真正画出来的：动画时是小数
    const P = { curve: 1, dots: -1, ghost: null };  // 一笔画的进度（0~1 从左往右）、已描几个点（-1 = 全画）、上一条的淡影
    let ui = null, dead = false, G = null;
    const T0 = performance.now(), now = () => (performance.now() - T0) / 1000;
    let seq = null;                                 // 课本三步：{ t0, rows }
    let tween = null;                               // a 变号：{ t0, dur, from, to }

    // ---------- 画布：整块黑板就是一张 CanvasTexture ----------
    const canvas = document.createElement('canvas');
    canvas.width = CW; canvas.height = CH;
    const g2 = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;

    /** 画一条 y = ax²+bx+c。prog：从左往右画到哪儿（1 = 整条） */
    function plotCurve(a, b, c, prog = 1) {
      const xEnd = XMIN + (XMAX - XMIN) * prog;
      g2.beginPath();
      let on = false;
      for (let x = XMIN; x <= xEnd + 1e-9; x += 0.01) {
        const y = a * x * x + b * x + c;
        const X = sx(x), Y = Math.max(PY0 - 400, Math.min(PY1 + 400, sy(y)));
        if (!on) { g2.moveTo(X, Y); on = true; } else g2.lineTo(X, Y);
      }
      g2.stroke();
    }

    function paint() {
      const a = V.a, b = V.b, c = V.c;
      // 纸面
      g2.clearRect(0, 0, CW, CH);
      g2.fillStyle = '#fdfaf1'; g2.fillRect(0, 0, CW, CH);
      const pg = g2.createLinearGradient(0, 0, 0, CH);
      pg.addColorStop(0, 'rgba(255,255,255,0.55)'); pg.addColorStop(1, 'rgba(214,199,168,0.20)');
      g2.fillStyle = pg; g2.fillRect(0, 0, CW, CH);
      g2.strokeStyle = '#ddd0b3'; g2.lineWidth = 4; g2.strokeRect(5, 5, CW - 10, CH - 10);

      // 顶上那一行表达式
      const parts = eqParts(a, b, c);
      g2.font = '600 56px "Times New Roman", Georgia, serif';
      g2.textBaseline = 'alphabetic'; g2.textAlign = 'left';
      let tw = 0; for (const p of parts) tw += g2.measureText(p.t).width;
      let px = (CW - tw) / 2;
      for (const p of parts) { g2.fillStyle = p.c; g2.fillText(p.t, px, 86); px += g2.measureText(p.t).width; }

      // 网格 + 曲线，全裁在坐标系里
      g2.save();
      g2.beginPath(); g2.rect(PX0, PY0, PX1 - PX0, PY1 - PY0); g2.clip();

      g2.strokeStyle = '#e7ebf2'; g2.lineWidth = 1.6;
      for (let x = Math.ceil(XMIN); x <= Math.floor(XMAX); x++) { const X = sx(x); g2.beginPath(); g2.moveTo(X, PY0); g2.lineTo(X, PY1); g2.stroke(); }
      for (let y = Math.ceil(YMIN); y <= Math.floor(YMAX); y++) { const Y = sy(y); g2.beginPath(); g2.moveTo(PX0, Y); g2.lineTo(PX1, Y); g2.stroke(); }

      // 上一条的淡影：拖滑杆、变号时能看出「从哪儿变到哪儿」
      if (P.ghost) {
        g2.strokeStyle = 'rgba(232,85,47,0.26)'; g2.lineWidth = 4; g2.setLineDash([8, 9]);
        plotCurve(P.ghost.a, P.ghost.b, P.ghost.c, 1);
        g2.setLineDash([]);
      }

      // 对照曲线 y = x²（灰虚线）
      g2.strokeStyle = 'rgba(112,124,142,0.55)'; g2.lineWidth = 3; g2.setLineDash([10, 8]);
      plotCurve(1, 0, 0, 1);
      g2.setLineDash([]);

      // 当前这条抛物线
      g2.strokeStyle = C_CURVE; g2.lineWidth = 5.5; g2.lineJoin = 'round'; g2.lineCap = 'round';
      plotCurve(a, b, c, P.curve);

      // 描出来的点（课本「描点」那一步：一个一个落下来）
      const showDots = P.dots < 0 ? DOTX.length : P.dots;
      for (let i = 0; i < Math.min(showDots, DOTX.length); i++) {
        const x = DOTX[i], y = a * x * x + b * x + c;
        if (y < YMIN || y > YMAX) continue;
        g2.beginPath(); g2.arc(sx(x), sy(y), 6.5, 0, Math.PI * 2);
        g2.fillStyle = '#fffdf6'; g2.fill();
        g2.lineWidth = 3.2; g2.strokeStyle = C_CURVE; g2.stroke();
      }
      g2.restore();

      // 坐标轴
      g2.strokeStyle = INK; g2.lineWidth = 3.2;
      g2.beginPath(); g2.moveTo(PX0, sy(0)); g2.lineTo(PX1 + 14, sy(0)); g2.stroke();
      g2.beginPath(); g2.moveTo(sx(0), PY1); g2.lineTo(sx(0), PY0 - 14); g2.stroke();
      g2.beginPath(); g2.moveTo(PX1 + 14, sy(0)); g2.lineTo(PX1 + 2, sy(0) - 8); g2.lineTo(PX1 + 2, sy(0) + 8); g2.closePath(); g2.fillStyle = INK; g2.fill();
      g2.beginPath(); g2.moveTo(sx(0), PY0 - 14); g2.lineTo(sx(0) - 8, PY0 - 2); g2.lineTo(sx(0) + 8, PY0 - 2); g2.closePath(); g2.fill();

      // 刻度
      g2.font = '500 26px "PingFang SC", "Microsoft YaHei", sans-serif';
      g2.fillStyle = '#5b6373'; g2.textAlign = 'center'; g2.textBaseline = 'top';
      for (let x = Math.ceil(XMIN); x <= Math.floor(XMAX); x++) { if (!x) continue; g2.fillText(String(x).replace('-', '−'), sx(x), sy(0) + 10); }
      g2.textAlign = 'right'; g2.textBaseline = 'middle';
      for (let y = Math.ceil(YMIN); y <= Math.floor(YMAX); y++) { if (!y) continue; g2.fillText(String(y).replace('-', '−'), sx(0) - 12, sy(y)); }
      g2.textAlign = 'right'; g2.textBaseline = 'top';
      g2.fillText('O', sx(0) - 10, sy(0) + 8);
      g2.font = 'italic 600 34px "Times New Roman", serif'; g2.fillStyle = INK;
      g2.textAlign = 'left'; g2.textBaseline = 'alphabetic';
      g2.fillText('x', PX1 + 18, sy(0) + 40);
      g2.fillText('y', sx(0) + 14, PY0 + 18);

      // 对称轴、顶点、与 y 轴交点：线连完了才出现
      const vx = Math.abs(a) < 1e-9 ? null : -b / (2 * a);
      const vy = vx === null ? c : a * vx * vx + b * vx + c;
      if (vx !== null && P.curve > 0.99) {
        g2.save();
        g2.strokeStyle = 'rgba(47,158,143,0.9)'; g2.lineWidth = 2.6; g2.setLineDash([9, 7]);
        g2.beginPath(); g2.moveTo(sx(vx), PY0 + 4); g2.lineTo(sx(vx), PY1 - 4); g2.stroke();
        g2.restore();
        if (vy > YMIN && vy < YMAX) {
          const VX = sx(vx), VY = sy(vy);
          g2.beginPath(); g2.arc(VX, VY, 11, 0, Math.PI * 2); g2.fillStyle = '#ffc83d'; g2.fill();
          g2.lineWidth = 3; g2.strokeStyle = '#8a6a12'; g2.stroke();
          g2.font = '600 26px "PingFang SC", "Microsoft YaHei", sans-serif'; g2.fillStyle = '#7a5f10';
          g2.textAlign = 'left'; g2.textBaseline = 'bottom';
          g2.fillText('顶点', VX + 16, VY - 6);
        }
        if (c >= YMIN && c <= YMAX) {
          g2.beginPath(); g2.arc(sx(0), sy(c), 8, 0, Math.PI * 2);
          g2.fillStyle = '#ffffff'; g2.fill(); g2.lineWidth = 3.4; g2.strokeStyle = C_C; g2.stroke();
        }
      }

      // 右下角的小注
      g2.font = '500 24px "PingFang SC", "Microsoft YaHei", sans-serif';
      g2.fillStyle = '#6f7889'; g2.textAlign = 'right'; g2.textBaseline = 'bottom';
      g2.fillText(seq ? '课本：列表 → 描点 → 连线' : '灰虚线：y = x²（课本图 27.2-1）', PX1, CH - 16);

      tex.needsUpdate = true;
    }

    // ---------- 立体：一块立在书页上的小黑板 ----------
    const board = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex }));
    board.position.set(0, H / 2, 0.0045);
    board.userData.noFrame = true;
    const backer = new THREE.Mesh(new THREE.BoxGeometry(W * 1.012, H * 1.012, 0.006), new THREE.MeshLambertMaterial({ color: 0xf0e6cd }));
    backer.position.set(0, H / 2, 0);
    backer.castShadow = true; backer.receiveShadow = true; backer.userData.noFrame = true;
    const stand = new THREE.Group();
    stand.add(backer, board);
    stand.rotation.x = 0.16;                              // 稍微朝读者倾一点，像立着的一张卡片
    root.add(stand);

    // 板子投在书页上的影子
    const shTex = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 160;
      const q = c.getContext('2d');
      const gr = q.createRadialGradient(128, 80, 6, 128, 80, 124);
      gr.addColorStop(0, 'rgba(40,32,18,0.42)'); gr.addColorStop(0.55, 'rgba(40,32,18,0.16)'); gr.addColorStop(1, 'rgba(40,32,18,0)');
      q.fillStyle = gr; q.fillRect(0, 0, 256, 160);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.35, 0.30), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: 0.5 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.0016, -0.045);
    shadow.userData.noFrame = true;
    root.add(shadow);

    // ---------- 状态 → 面板 ----------
    const facts = () => {
      const a = S.a, b = S.b, c = S.c;
      const vx = Math.abs(a) < 1e-9 ? null : -b / (2 * a);
      const vy = vx === null ? null : a * vx * vx + b * vx + c;
      return { vx, vy };
    };
    const sync = () => {
      const { vx, vy } = facts();
      R.set('open', Math.abs(S.a) < 1e-9 ? '不是抛物线' : S.a > 0 ? '向上' : '向下');
      R.set('vertex', vx === null ? '—' : `(${fnum(vx)}, ${fnum(vy)})`);
      R.set('sym', vx === null ? '—' : Math.abs(vx) < 1e-9 ? 'x = 0（y 轴）' : `x = ${fnum(vx)}`);
      R.set('cut', `(0, ${fnum(S.c)})`);
      if (Math.abs(S.a) < 1e-9) hintEl.innerHTML = 'a = 0 时就不是二次函数了：图像变成一条直线。把 a 拨开 0。';
      else if (S.a < 0) hintEl.innerHTML = '开口向下：a &lt; 0，抛物线最高点就是顶点。';
      else hintEl.innerHTML = '开口向上：a &gt; 0，顶点是抛物线的最低点。a 越大，开口越小。';
      if (S.a < -1e-9) G?.done('a');
      if (Math.abs(S.b) > 1e-9) G?.done('b');
      if (Math.abs(S.c - 2) < 1e-9) G?.done('c');
    };

    // ---------- 控件 ----------
    let R = null;
    const hintEl = note('', 'hint');
    const pull = () => {                                  // 滑杆动了：把新值搬到板上，并把上一条留成淡影
      P.ghost = { ...V };
      V.a = S.a; V.b = S.b; V.c = S.c;
      P.curve = 1; P.dots = -1;
      seq = null; tween = null;
      paint(); sync();
    };
    const SA = slider('a（二次项系数）', { min: -3, max: 3, step: 1, value: 1, fmt: (v) => fnum(v), onInput: (v) => { S.a = v; pull(); } });
    const SB = slider('b（一次项系数）', { min: -8, max: 8, step: 1, value: 0, fmt: (v) => fnum(v), onInput: (v) => { S.b = v; pull(); } });
    const SC = slider('c（常数项）', { min: -4, max: 6, step: 1, value: 0, fmt: (v) => fnum(v), onInput: (v) => { S.c = v; pull(); } });
    R = readout([
      { key: 'open', label: '开口方向' },
      { key: 'sym', label: '对称轴' },
      { key: 'vertex', label: '顶点' },
      { key: 'cut', label: '与 <i>y</i> 轴交点' },
    ]);
    const T = table(['x', 'y = ax²'], { note: '课本表 27.1 就是这个表：先列表，再描点，最后连线' });

    const presets = buttons([
      { text: 'y = x²', onClick: () => setABC(1, 0, 0) },
      { text: 'y = 2x²', onClick: () => setABC(2, 0, 0) },
      { text: 'y = −x²', onClick: () => setABC(-1, 0, 0) },
      { text: 'y = x² − 4x + 3', ghost: true, onClick: () => setABC(1, -4, 3) },
    ]);
    function setABC(a, b, c) {
      P.ghost = { ...V };
      S.a = a; S.b = b; S.c = c;
      SA.set(a); SB.set(b); SC.set(c);
      V.a = a; V.b = b; V.c = c;
      P.curve = 1; P.dots = -1; seq = null; tween = null;
      paint(); sync();
    }

    // ---------- 课本三步：列表 → 描点 → 连线 ----------
    function playBook() {
      if (Math.abs(S.a) < 1e-9) { hintEl.innerHTML = 'a = 0 画不出抛物线，先把 a 拨开 0。'; return; }
      V.a = S.a; V.b = S.b; V.c = S.c;
      P.ghost = null; P.dots = 0; P.curve = 0;
      T.clear();
      seq = { t0: now(), rows: 0 };
      hintEl.innerHTML = '第 1 步 · 列表：按 x 的值一个个算出 y = ax²。';
      paint();
    }
    // ---------- a 变号：连续翻过去，中间经过 a = 0 那一瞬 ----------
    function flipA() {
      if (!S.a) { hintEl.innerHTML = 'a 现在是 0，先拨一个非零的数（比如 1）。'; return; }
      P.ghost = { ...V };
      tween = { t0: now(), dur: 1.05, from: { ...V }, to: { a: -S.a, b: S.b, c: S.c } };
      hintEl.innerHTML = 'a 变号：整条曲线绕着顶点翻过去，经过 a = 0 时退化成一条直线。';
    }

    // ---------- 自己造的预设：填 a、b、c（整数），存成按钮，记在浏览器里 ----------
    const LS = 'livebook.ercihs.presets.v1';
    const loadSaved = () => {
      try {
        const arr = JSON.parse(localStorage.getItem(LS) || '[]');
        return Array.isArray(arr) ? arr.filter((p) => p && [p.a, p.b, p.c].every((v) => Number.isFinite(v))) : [];
      } catch { return []; }
    };
    const keepSaved = (arr) => { try { localStorage.setItem(LS, JSON.stringify(arr)); } catch { /* 隐私模式：这次能用，存不下 */ } };
    const eqText = (a, b, c) => {
      let s = 'y = ';
      if (Math.abs(a) === 1) s += a < 0 ? '−x²' : 'x²';
      else s += fnum(a) + 'x²';
      if (b) s += (b > 0 ? ' + ' : ' − ') + (Math.abs(b) === 1 ? '' : fnum(Math.abs(b))) + 'x';
      if (c) s += (c > 0 ? ' + ' : ' − ') + fnum(Math.abs(c));
      return s;
    };
    const saved = loadSaved();
    const chips = h('div', { class: 'ec-chips' });
    const numIn = (v, lo, hi) => h('input', { class: 'ec-num', type: 'number', step: '1', min: String(lo), max: String(hi), value: String(v) });
    const inA = numIn(1, -3, 3), inB = numIn(0, -8, 8), inC = numIn(0, -4, 6);
    const inName = h('input', { class: 'ec-name', type: 'text', placeholder: '起个名（可不填）', maxlength: '14' });
    const pick = (el, lo, hi) => { const v = Math.max(lo, Math.min(hi, Math.round(Number(el.value) || 0))); el.value = String(v); return v; };
    const animRow = buttons([
      { text: '▶ 课本三步', onClick: playBook },
      { text: 'a 变号（翻过来）', onClick: flipA },
      { text: '回到 y = x²', ghost: true, onClick: () => setABC(1, 0, 0) },
    ]);
    const customEl = h('div', { class: 'ec-custom' },
      h('div', { class: 'ec-crow' },
        h('span', { class: 'ec-lab' }, '自己造一条：'),
        h('label', {}, 'a', inA), h('label', {}, 'b', inB), h('label', {}, 'c', inC)),
      h('div', { class: 'ec-crow' },
        inName,
        h('button', { class: 'go ec-add', onclick: () => {
          const raw = [Number(inA.value) || 0, Number(inB.value) || 0, Number(inC.value) || 0];
          const a = pick(inA, -3, 3), b = pick(inB, -8, 8), c = pick(inC, -4, 6);
          const over = [['a', raw[0], a, '−3~3'], ['b', raw[1], b, '−8~8'], ['c', raw[2], c, '−4~6']].filter((o) => Math.round(o[1]) !== o[2]);
          const t = (inName.value || '').trim().slice(0, 14);
          saved.push({ a, b, c, t });
          while (saved.length > 8) saved.shift();                 // 最多留 8 条，多的顶掉最旧的
          keepSaved(saved); inName.value = ''; paintChips(); setABC(a, b, c);
          if (over.length) hintEl.innerHTML = over.map((o) => `${o[0]} 只能 ${o[3]}`).join('，') + '，已按边界存（顶点也是按边界的值算的）。';
        } }, '＋ 存成按钮')),
      chips);

    function paintChips() {
      chips.innerHTML = '';
      if (!saved.length) { chips.append(h('span', { class: 'ec-empty' }, '还没有自己的预设')); return; }
      saved.forEach((p, i) => {
        const eq = eqText(p.a, p.b, p.c);
        // 起了名的，后面把式子也带上——名字是随口起的，式子才是这条按钮真正干的事
        const label = p.t && p.t !== eq ? `${p.t} · ${eq}` : eq;
        const vx = p.a ? `顶点 ${fnum(-p.b / (2 * p.a))}, ${fnum(p.c - (p.b * p.b) / (4 * p.a))}` : 'a = 0 不是二次函数';
        const b = h('button', { class: 'go ghost ec-chip', title: `${eq}（${vx}）`, onclick: () => setABC(p.a, p.b, p.c) }, label);
        b.append(h('span', { class: 'ec-x', title: '删掉这条', onclick: (e) => { e.stopPropagation(); saved.splice(i, 1); keepSaved(saved); paintChips(); } }, '×'));
        chips.append(b);
      });
    }
    paintChips();

    // 这几个控件的样式跟着活页走，关掉活页就一起撤掉
    const css = document.createElement('style');
    css.textContent = [
      '.ec-custom{margin:2px 0 14px}',
      '.ec-crow{display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap}',
      '.ec-lab{font-size:13px;color:#6b7280}',
      '.ec-custom label{font-size:13px;color:#6b7280;display:flex;align-items:center;gap:4px}',
      '.ec-num{width:54px;padding:2px 4px;border:1px solid #d6cdb9;border-radius:6px;background:#fffdf6;font:inherit;font-size:13px;text-align:center}',
      '.ec-name{flex:1;min-width:96px;padding:3px 8px;border:1px solid #d6cdb9;border-radius:6px;background:#fffdf6;font:inherit;font-size:13px}',
      '.ec-add{padding:3px 10px;font-size:13px;white-space:nowrap;width:auto;flex:0 0 auto}',
      '.ec-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:flex-start}',
      '.ec-chip{position:relative;padding:3px 18px 3px 8px;font-size:13px;width:auto;flex:0 0 auto}',
      '.ec-x{position:absolute;right:3px;top:0;font-size:12px;line-height:1.6;color:#a8aeb8;cursor:pointer}',
      '.ec-x:hover{color:#cf3f2f}',
      '.ec-empty{font-size:12px;color:#a8aeb8}',
    ].join('');
    document.head.append(css);

    paint();

    return {
      group: root, card: false, place: 'spread', scale: 0.95,
      size: { w: W, d: H, h: H },
      view: { elev: 20, azim: 0, lookY: 0.5, margin: 1.46 },

      mount(u) {
        ui = u;
        const box = document.createElement('div');
        box.className = 'ec-board';
        box.append(
          note('课本的 <i>y</i> = <i>x</i>² 是这张图里 <i>a</i> = 1 的那一条（灰虚线）。先点「▶ 课本三步」看它是怎么画出来的。'),
          hintEl,
          animRow.el,
          SA.el, SB.el, SC.el,
          T.el,
          R.el,
          presets.el,
          customEl,
        );
        u.controls?.append(box);
        G = goals(u, [
          ['a', '把 a 拉成负数，看开口向下'],
          ['b', '把 b 拉开 0，让对称轴离开 y 轴'],
          ['c', '把 c 拉到 2，让图像整体上移 2 格'],
        ]);
        u.go?.(1);
        sync();
        requestAnimationFrame(() => aim?.([0, Math.sin(0.35), Math.cos(0.35)]));
      },

      update() {
        if (dead) return;
        // a 变号：连续插值，画出来是「翻过去」而不是跳一下
        if (tween) {
          const k = clamp((now() - tween.t0) / tween.dur, 0, 1), e = k * k * (3 - 2 * k);
          V.a = tween.from.a + (tween.to.a - tween.from.a) * e;
          V.b = tween.from.b + (tween.to.b - tween.from.b) * e;
          V.c = tween.from.c + (tween.to.c - tween.from.c) * e;
          paint();
          if (k >= 1) {
            S.a = Math.round(tween.to.a); S.b = Math.round(tween.to.b); S.c = Math.round(tween.to.c);
            SA.set(S.a); SB.set(S.b); SC.set(S.c);
            tween = null; P.ghost = null; V.a = S.a; V.b = S.b; V.c = S.c;
            paint(); sync();
          }
          return;
        }
        // 课本三步
        if (seq) {
          const t = now() - seq.t0;
          const tList = DOTX.length * T_LIST, tDots = tList + DOTX.length * T_DOT, tCurve = tDots + T_CURVE;
          const rows = Math.min(DOTX.length, Math.floor(t / T_LIST) + 1);
          while (seq.rows < rows) {
            const x = DOTX[seq.rows++];
            const y = Math.round(V.a * x * x * 100) / 100;
            T.add([String(x).replace('-', '−'), fnum(y)], { highlight: false });
          }
          P.dots = t < tList ? 0 : Math.min(DOTX.length, Math.floor((t - tList) / T_DOT) + 1);
          P.curve = clamp((t - tDots) / T_CURVE, 0, 1);
          if (t < tList) hintEl.innerHTML = '第 1 步 · 列表：按 x 的值一个个算出 y = ax²。';
          else if (t < tDots) hintEl.innerHTML = '第 2 步 · 描点：把每一对 (x, y) 点到坐标平面里。';
          else if (t < tCurve) hintEl.innerHTML = '第 3 步 · 连线：用光滑曲线把点顺次连起来，得到抛物线。';
          paint();
          if (t >= tCurve) {
            seq = null; P.dots = -1; P.curve = 1; paint();
            hintEl.innerHTML = Math.abs(S.a) === 1
              ? '三步做完：<i>y</i> = <i>ax</i>² 的图像是一条抛物线。现在拉 a，看开口怎么变；点「a 变号」能看它翻到下面。'
              : '三步做完：<i>y</i> = <i>ax</i>² 的图像是一条抛物线。把 a 拉回 1，就和课本那条 <i>y</i> = <i>x</i>² 重合。';
          }
        }
      },

      dispose() {
        dead = true;
        css.remove();
        tex.dispose(); shTex.dispose();
        board.geometry.dispose(); board.material.dispose();
        backer.geometry.dispose(); backer.material.dispose();
        shadow.geometry.dispose(); shadow.material.dispose();
      },
    };
  },
};
