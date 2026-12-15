/* =============================================================
 * visualizer.js —— 視覺化外殼（前端表現層）
 *
 *   (1) rec      步驟紀錄器：你的演算法呼叫 rec.record() 拍一張「快照」
 *   (2) layoutOf 計算每個節點在 SVG 上的座標
 *   (3) drawFrame 把一張快照畫到 SVG 上（兩張快照之間做移動動畫）
 *   (4) player   上一步 / 下一步 / 播放 / 暫停 / 重新開始 / 直接結束
 *
 * 設計概念（快照佇列 Snapshot Queue）：
 *   你的 insert / remove 等函式照平常一樣「一次跑完」，
 *   跑的過程中每到關鍵時刻就 rec.record(...) 存一張快照到 steps[]。
 *   跑完之後，播放器再一張一張把 steps[] 播出來。
 *   所以你的演算法裡完全不需要寫非同步、計時器之類的前端程式。
 *
 * 整個檔案包在 (function () { ... })() 裡面，
 * 只是為了不讓這裡的變數名稱跟你在 tree.js 取的名字撞在一起。
 * 對外只公開兩個東西：rec（給 tree.js 用）、viz（給 app.js 用）。
 * ============================================================= */

(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  /* -----------------------------------------------------------
   * 共用小工具
   * --------------------------------------------------------- */

  // 讀出節點的值：支援 value / key / val / data 幾種常見命名
  function nodeValue(node) {
    if (node.value !== undefined) return node.value;
    if (node.key !== undefined) return node.key;
    if (node.val !== undefined) return node.val;
    if (node.data !== undefined) return node.data;
    return '?';
  }

  // 一條邊用「兩端節點的 id」當名字，不分方向
  function edgeKey(a, b) {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }

  // 對快照樹的每個節點做某件事（前序）
  function forEachNode(n, fn) {
    if (!n) return;
    fn(n);
    forEachNode(n.left, fn);
    forEachNode(n.right, fn);
  }

  /* -----------------------------------------------------------
   * (1) 步驟紀錄器 rec
   * --------------------------------------------------------- */

  const MAX_STEPS = 3000;
  const MARK_NAMES = ['current', 'visited', 'done', 'warn', 'path', 'visitedPath', 'edges', 'pointers'];

  const rec = {
    title: '',
    steps: [],

    // 每個「真正的節點物件」對應一個固定編號，
    // 這樣節點換位置時，畫面才知道「是同一顆」而做滑動動畫。
    _ids: new WeakMap(),
    _nextId: 1,

    /** 開始一個新的操作（app.js 會幫你呼叫，你不用管） */
    begin(title) {
      this.title = title;
      this.steps = [];
    },

    /**
     * 拍一張快照，畫面上就會多一個步驟。
     * @param root    樹根（通常傳 this.root）
     * @param message 這一步的文字說明
     * @param marks   要標示的東西（都可省略）：
     *   current  目前處理中的節點（橘）     visited  已拜訪（藍）
     *   done     完成 / 找到（綠）          warn     警告 / 失衡（紅）
     *   path     [n1, n2, n3] 相鄰節點之間的邊會高亮
     *   edges    [[父, 子], [父, 子]] 指定要高亮的邊
     *   pointers { cur: 節點, parent: 節點 } 在節點上方顯示指標名稱
     *   以上「節點」可以放節點物件，也可以直接放數值。
     */
    record(root, message, marks) {
      if (this.steps.length >= MAX_STEPS) {
        throw new Error(`步驟已經超過 ${MAX_STEPS} 步，演算法可能進入無窮迴圈`);
      }
      if (root && typeof root === 'object' && 'root' in root && !('left' in root)) {
        throw new Error('rec.record 的第一個參數請傳 this.root（樹根節點），不是 this（整棵樹物件）');
      }
      const tree = this._snapshot(root);
      this.steps.push({
        tree,
        message: String(message ?? ''),
        marks: this._resolveMarks(marks || {}, tree),
      });
    },

    /** 發生錯誤時加一個紅字步驟（沿用上一張快照的樹） */
    fail(message) {
      const last = this.steps[this.steps.length - 1];
      this.steps.push({
        tree: last ? last.tree : null,
        message,
        marks: this._resolveMarks({}, null),
        error: true,
      });
    },

    _idOf(node) {
      if (!this._ids.has(node)) this._ids.set(node, this._nextId++);
      return this._ids.get(node);
    },

    // 把你的樹複製成一份「純資料」：之後你的樹再怎麼改，這張快照都不會變
    _snapshot(root) {
      const seen = new Set();
      const walk = (node) => {
        if (node === null || node === undefined) return null;
        if (typeof node !== 'object') {
          throw new Error(`left / right 應該是節點物件或 null，卻拿到 ${JSON.stringify(node)}`);
        }
        if (seen.has(node)) {
          throw new Error(`節點 ${nodeValue(node)} 在樹裡出現了兩次（指標繞成圈，或有兩個父節點都指向它），請檢查 left / right 的設定`);
        }
        seen.add(node);
        return {
          id: this._idOf(node),
          value: nodeValue(node),
          // 如果 tree.js 有定義 describeNode(node)，就把它的回傳文字顯示在節點下方
          info: typeof describeNode === 'function' ? String(describeNode(node) ?? '') : '',
          left: walk(node.left),
          right: walk(node.right),
        };
      };
      return walk(root);
    },

    // 把 marks 裡的「節點物件或數值」換成節點編號
    _resolveMarks(m, tree) {
      for (const k of Object.keys(m)) {
        if (!MARK_NAMES.includes(k)) {
          console.warn(`rec.record：不認得標示名稱「${k}」，可用的有 ${MARK_NAMES.join(', ')}`);
        }
      }
      const byValue = new Map();
      forEachNode(tree, (n) => {
        if (!byValue.has(n.value)) byValue.set(n.value, []);
        byValue.get(n.value).push(n.id);
      });
      const ids = (x) => {
        if (x === null || x === undefined) return [];
        const list = Array.isArray(x) ? x : [x];
        const out = [];
        for (const item of list) {
          if (item === null || item === undefined) continue;
          if (typeof item === 'object') out.push(this._idOf(item));
          else out.push(...(byValue.get(item) || []));
        }
        return out;
      };

      const edges = new Set();
      const addPath = (list) => {
        const p = ids(list);
        for (let i = 0; i + 1 < p.length; i++) edges.add(edgeKey(p[i], p[i + 1]));
      };
      if (m.path) addPath(m.path);
      if (Array.isArray(m.edges)) {
        if (m.edges.length && !Array.isArray(m.edges[0])) addPath(m.edges);   // 只給了一組 [父, 子]
        else for (const pair of m.edges) addPath(pair);
      }

      // 藍色的邊（走過的路徑）
      const visitedEdges = new Set();
      const vp = ids(m.visitedPath);
      for (let i = 0; i + 1 < vp.length; i++) visitedEdges.add(edgeKey(vp[i], vp[i + 1]));

      const pointers = [];
      if (m.pointers) {
        for (const [label, target] of Object.entries(m.pointers)) {
          for (const id of ids(target)) pointers.push({ label, id });
        }
      }

      return {
        current: new Set(ids(m.current)),
        visited: new Set(ids(m.visited)),
        done: new Set(ids(m.done)),
        warn: new Set(ids(m.warn)),
        edges,
        visitedEdges,
        pointers,
      };
    },
  };

  /* -----------------------------------------------------------
   * (2) 座標計算
   *   x：依「中序走訪」的順序由左到右排 → 保證任何形狀的樹都不會重疊
   *   y：依節點深度
   * --------------------------------------------------------- */

  const NODE_R = 22;       // 節點半徑
  const GAP_X = 58;        // 水平間距
  const GAP_Y = 86;        // 每層的垂直間距
  const PAD_X = 50;
  const PAD_TOP = 84;      // 上方留空間給指標標籤
  const PAD_BOTTOM = 56;
  const MIN_W = 640;       // 樹很小時，不要被放得超大
  const MIN_H = 380;

  function layoutOf(step) {
    if (step._layout) return step._layout;   // 算過就不再算

    const pos = new Map();      // id → {x, y}
    const parent = new Map();   // id → 父節點 id（根是 null）
    const nodes = new Map();    // id → 快照節點
    let index = 0;
    let maxDepth = 0;

    const walk = (n, depth, parentId) => {
      if (!n) return;
      walk(n.left, depth + 1, n.id);
      pos.set(n.id, { x: index * GAP_X, y: depth * GAP_Y });
      parent.set(n.id, parentId);
      nodes.set(n.id, n);
      index++;
      maxDepth = Math.max(maxDepth, depth);
      walk(n.right, depth + 1, n.id);
    };
    walk(step.tree, 0, null);

    // 置中：算出整棵樹的寬度，再整體平移到畫布中間
    const contentW = Math.max(0, index - 1) * GAP_X;
    const contentH = maxDepth * GAP_Y;
    const w = Math.max(MIN_W, contentW + PAD_X * 2);
    const h = Math.max(MIN_H, contentH + PAD_TOP + PAD_BOTTOM);
    const dx = (w - contentW) / 2;
    for (const p of pos.values()) {
      p.x += dx;
      p.y += PAD_TOP;
    }

    step._layout = { pos, parent, nodes, vb: [0, 0, w, h] };
    return step._layout;
  }

  /* -----------------------------------------------------------
   * (3) 繪圖：從快照 from 漸變到快照 to，t 從 0 走到 1
   * --------------------------------------------------------- */

  const svg = $('canvas');
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs, text) {
    const e = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
    if (text !== undefined) e.textContent = text;
    return e;
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function stateOf(id, marks) {
    if (marks.warn.has(id)) return 'warn';
    if (marks.current.has(id)) return 'current';
    if (marks.done.has(id)) return 'done';
    if (marks.visited.has(id)) return 'visited';
    return '';
  }

  // 估計文字寬度（中文字比較寬）
  function textWidth(s) {
    let w = 0;
    for (const ch of String(s)) w += ch.charCodeAt(0) > 255 ? 13 : 7.5;
    return w;
  }

  function drawFrame(from, to, t) {
    const B = layoutOf(to);
    const A = from ? layoutOf(from) : B;
    const e = ease(t);
    const marks = to.marks;

    // 畫布範圍也一起漸變，樹變大變小時才不會突然跳動
    svg.setAttribute('viewBox', B.vb.map((v, i) => lerp(A.vb[i], v, e).toFixed(1)).join(' '));

    // 節點在這一格畫面的位置：兩張快照都有 → 內插；只在一邊有 → 用那邊的位置
    const posAt = (id) => {
      const a = A.pos.get(id);
      const b = B.pos.get(id);
      if (a && b) return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) };
      return b || a;
    };

    const edgeLayer = svgEl('g');
    const nodeLayer = svgEl('g');
    const ptrLayer = svgEl('g');

    const addLine = (pid, id, opacity, highlighted) => {
      const p = posAt(pid);
      const c = posAt(id);
      edgeLayer.append(svgEl('line', {
        class: highlighted ? 'edge hl' : (marks.visitedEdges.has(edgeKey(pid, id)) ? 'edge visited' : 'edge'),
        x1: p.x.toFixed(1), y1: p.y.toFixed(1),
        x2: c.x.toFixed(1), y2: c.y.toFixed(1),
        opacity: opacity.toFixed(3),
      }));
    };

    // 邊：新快照裡的邊（新出現的淡入）
    const drawn = new Set();
    for (const [id, pid] of B.parent) {
      if (pid === null) continue;
      const key = edgeKey(pid, id);
      drawn.add(key);
      const existed = A.parent.get(id) === pid;
      addLine(pid, id, existed ? 1 : e, marks.edges.has(key));
    }
    // 舊快照有、新快照沒有的邊：淡出
    if (A !== B) {
      for (const [id, pid] of A.parent) {
        if (pid === null || drawn.has(edgeKey(pid, id))) continue;
        addLine(pid, id, 1 - e, false);
      }
    }

    // 節點
    for (const [id, n] of B.nodes) {
      const appearing = !A.nodes.has(id);
      nodeLayer.append(nodeGroup(n, posAt(id), stateOf(id, marks), appearing ? e : 1));
    }
    if (A !== B) {
      for (const [id, n] of A.nodes) {
        if (B.nodes.has(id)) continue;
        nodeLayer.append(nodeGroup(n, A.pos.get(id), 'removed', 1 - e));   // 被刪掉的節點淡出
      }
    }

    // 指標標籤（同一個節點有好幾個就往上疊）
    const stack = new Map();
    for (const { label, id } of marks.pointers) {
      if (!B.pos.has(id)) continue;
      const k = stack.get(id) || 0;
      stack.set(id, k + 1);
      const p = posAt(id);
      const w = textWidth(label) + 12;
      const y = p.y - NODE_R - 10 - 22 * k;
      const g = svgEl('g', { class: 'ptr', transform: `translate(${p.x.toFixed(1)},${y.toFixed(1)})` });
      g.append(svgEl('rect', { x: (-w / 2).toFixed(1), y: -18, width: w.toFixed(1), height: 18, rx: 4 }));
      g.append(svgEl('text', { y: -5 }, label));
      if (k === 0) g.append(svgEl('path', { d: 'M -5 0 L 5 0 L 0 6 Z' }));
      ptrLayer.append(g);
    }

    const layers = [edgeLayer, nodeLayer, ptrLayer];
    if (B.nodes.size === 0) {
      layers.push(svgEl('text', { class: 'empty', x: B.vb[2] / 2, y: B.vb[3] / 2 }, '（空樹）'));
    }
    svg.replaceChildren(...layers);
  }

  function nodeGroup(n, p, state, opacity) {
    const label = String(n.value);
    const g = svgEl('g', {
      class: `node ${state}`.trim(),
      transform: `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`,
      opacity: opacity.toFixed(3),
      'data-value': label,
    });
    g.append(svgEl('circle', { r: NODE_R }));
    g.append(svgEl('text', { class: 'val', dy: '0.35em', 'font-size': label.length > 3 ? 12 : 16 }, label));
    if (n.info) g.append(svgEl('text', { class: 'info', y: NODE_R + 15 }, n.info));
    return g;
  }

  /* -----------------------------------------------------------
   * (4) 播放器
   * --------------------------------------------------------- */

  const SPEEDS = [2200, 1500, 1000, 600, 320];   // 自動播放時每一步的間隔（毫秒），對應速度 1~5
  const speedInput = $('speed');
  const stepInterval = () => SPEEDS[Number(speedInput.value) - 1] || 1000;
  const transitionMs = () => Math.min(500, stepInterval() * 0.6);

  let rafId = 0;
  function animate(from, to) {
    cancelAnimationFrame(rafId);
    const dur = from && from !== to ? transitionMs() : 0;
    if (dur === 0) {
      drawFrame(from, to, 1);
      return;
    }
    const start = performance.now();
    const frame = (now) => {
      const t = Math.min(1, (now - start) / dur);
      drawFrame(from, to, t);
      if (t < 1) rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);
  }

  const player = {
    steps: [],
    index: -1,
    shown: null,      // 目前畫面上顯示的那張快照
    timer: null,

    get playing() { return this.timer !== null; },

    load(steps) {
      this.pause();
      this.steps = steps;
      this.index = -1;
      renderLog();
      this.go(0);
    },
    go(i) {
      if (!this.steps.length) return;
      i = Math.max(0, Math.min(this.steps.length - 1, i));
      const from = this.shown;
      const to = this.steps[i];
      this.index = i;
      this.shown = to;
      animate(from, to);
      updatePanel();
    },
    next() {
      if (this.index < this.steps.length - 1) this.go(this.index + 1);
      else this.pause();      // 播到最後一步就自動停
    },
    prev()  { this.go(this.index - 1); },
    first() { this.go(0); },
    last()  { this.go(this.steps.length - 1); },

    play() {
      if (this.playing || this.steps.length <= 1) return;
      if (this.index >= this.steps.length - 1) this.go(0);   // 已在最後就從頭播
      this.timer = setInterval(() => this.next(), stepInterval());
      updatePanel();
    },
    pause() {
      if (this.timer !== null) clearInterval(this.timer);
      this.timer = null;
      updatePanel();
    },
    toggle() { this.playing ? this.pause() : this.play(); },
  };

  /* ---------- 文字說明、步驟紀錄、按鈕狀態 ---------- */

  const logEl = $('log');
  const msgEl = $('message');
  const btn = {
    first: $('btnFirst'), prev: $('btnPrev'), play: $('btnPlay'),
    next: $('btnNext'), last: $('btnLast'),
  };

  function renderLog() {
    logEl.replaceChildren(...player.steps.map((s, k) => {
      const li = document.createElement('li');
      li.textContent = s.message;
      if (s.error) li.classList.add('error');
      li.addEventListener('click', () => { player.pause(); player.go(k); });
      return li;
    }));
  }

  function updatePanel() {
    const n = player.steps.length;
    const i = player.index;
    const step = player.steps[i];

    $('stepCount').textContent = n ? `步驟 ${i + 1} / ${n}` : '尚無步驟';
    msgEl.textContent = step ? step.message : '';
    msgEl.classList.toggle('error', !!(step && step.error));

    btn.first.disabled = btn.prev.disabled = i <= 0;
    btn.next.disabled = btn.last.disabled = i >= n - 1;
    btn.play.disabled = n <= 1;
    btn.play.textContent = player.playing ? '⏸ 暫停' : '▶ 播放';

    // 步驟紀錄：標出目前這一步，並捲到看得見的位置
    const items = logEl.children;
    for (let k = 0; k < items.length; k++) items[k].classList.toggle('active', k === i);
    const li = items[i];
    if (li) {
      if (li.offsetTop < logEl.scrollTop) logEl.scrollTop = li.offsetTop;
      else if (li.offsetTop + li.offsetHeight > logEl.scrollTop + logEl.clientHeight) {
        logEl.scrollTop = li.offsetTop + li.offsetHeight - logEl.clientHeight;
      }
    }
  }

  // 按鈕
  btn.first.addEventListener('click', () => { player.pause(); player.first(); });
  btn.prev.addEventListener('click', () => { player.pause(); player.prev(); });
  btn.next.addEventListener('click', () => { player.pause(); player.next(); });
  btn.last.addEventListener('click', () => { player.pause(); player.last(); });
  btn.play.addEventListener('click', () => player.toggle());
  speedInput.addEventListener('input', () => {
    if (player.playing) {                // 播放中調速度：用新速度重新計時
      clearInterval(player.timer);
      player.timer = setInterval(() => player.next(), stepInterval());
    }
  });

  // 鍵盤：← → 上下一步、空白鍵 播放/暫停、Home / End
  document.addEventListener('keydown', (ev) => {
    if (ev.target.closest('input, textarea, select')) return;
    if (ev.key === 'ArrowRight') { player.pause(); player.next(); }
    else if (ev.key === 'ArrowLeft') { player.pause(); player.prev(); }
    else if (ev.key === 'Home') { player.pause(); player.first(); }
    else if (ev.key === 'End') { player.pause(); player.last(); }
    else if (ev.key === ' ' && !ev.target.closest('button')) { ev.preventDefault(); player.toggle(); }
  });

  /* -----------------------------------------------------------
   * 對外公開
   * --------------------------------------------------------- */
  window.rec = rec;
  window.viz = {
    load(steps, title) {
      $('opTitle').textContent = title || '';
      player.load(steps);
    },
  };
})();
