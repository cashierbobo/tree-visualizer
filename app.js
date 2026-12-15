/* =============================================================
 * app.js —— 把畫面上的按鈕「接」到 tree.js 的方法上
 *
 * 每按一次按鈕：
 *   1. rec.begin(標題)           清空步驟
 *   2. 呼叫 tree.insert(...) 等   你的演算法邊跑邊 rec.record(...)
 *   3. 最後再補一張「完成」快照
 *   4. viz.load(steps)          交給播放器一步一步播
 * ============================================================= */

(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let tree = new MyTree();

  /* ---------- 小工具 ---------- */

  // "50, 30 70" → [50, 30, 70]；如果有不是數字的就全部當字串
  function parseValues(text) {
    const tokens = String(text).split(/[\s,，、;；]+/).filter((s) => s !== '');
    const allNumbers = tokens.every((s) => !Number.isNaN(Number(s)));
    return allNumbers ? tokens.map(Number) : tokens;
  }

  let noticeTimer = 0;
  function notice(text) {
    const el = $('notice');
    el.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { el.textContent = ''; }, 5000);
  }

  // 執行一個操作，並把錄到的步驟交給播放器
  function run(title, action) {
    rec.begin(title);
    try {
      action();
      rec.record(tree.root, `✔ 完成：${title}`);
    } catch (err) {
      console.error(err);
      rec.fail(`⚠ 執行時發生錯誤：${err.message}（按 F12 打開 Console 可以看到是哪一行）`);
    }
    viz.load(rec.steps, title);
  }

  // 清空樹，再依序插入一組數值（測資按鈕、隨機按鈕共用）
  function buildTree(values, title) {
    $('valueInput').value = values.join(' ');
    tree = new MyTree();
    run(title, () => {
      for (const v of values) tree.insert(v);
    });
    $('btnLast').click();   // 直接跳到建好的樹（插入過程還在，按「重新開始」可以重看）
  }

  function runWithValues(verb, method) {
    const values = parseValues($('valueInput').value);
    if (!values.length) {
      notice('請先在輸入框輸入數值');
      $('valueInput').focus();
      return;
    }
    run(`${verb} ${values.join(', ')}`, () => {
      for (const v of values) tree[method](v);
    });
  }

  /* ---------- 操作按鈕 ----------
   * tree.js 裡沒有寫的方法（例如你把 levelorder 刪掉），對應的按鈕會自動隱藏。 */

  const OPS = [
    // [按鈕 id,   顯示名稱,    MyTree 的方法名, 需要輸入值?]
    ['btnInsert', '插入',      'insert',     true],
    ['btnRemove', '刪除',      'remove',     true],
    ['btnSearch', '搜尋',      'search',     true],
    ['btnPre',    '前序走訪',  'preorder',   false],
    ['btnIn',     '中序走訪',  'inorder',    false],
    ['btnPost',   '後序走訪',  'postorder',  false],
    ['btnLevel',  '層序走訪',  'levelorder', false],
  ];

  for (const [id, label, method, needsValue] of OPS) {
    const button = $(id);
    if (typeof tree[method] !== 'function') {
      button.hidden = true;
      continue;
    }
    button.addEventListener('click', () => {
      if (needsValue) runWithValues(label, method);
      else run(label, () => tree[method]());
    });
  }

  // 在輸入框按 Enter = 插入
  $('valueInput').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') $('btnInsert').click();
  });

  /* ---------- 從檔案讀取（.txt / .csv / .json） ---------- */

  $('fileInput').addEventListener('change', async (ev) => {
    const file = ev.target.files[0];
    ev.target.value = '';               // 讓同一個檔案可以再選一次
    if (!file) return;

    let values;
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.json')) {
        const data = JSON.parse(text);
        values = Array.isArray(data) ? data : data.values;
        if (!Array.isArray(values)) {
          throw new Error('JSON 請寫成陣列 [50, 30, 70]，或 {"values": [50, 30, 70]}');
        }
      } else {
        values = parseValues(text);
      }
    } catch (err) {
      notice(`讀檔失敗：${err.message}`);
      return;
    }
    if (!values.length) {
      notice('檔案裡沒有讀到任何數值');
      return;
    }

    $('valueInput').value = values.join(' ');
    tree = new MyTree();                // 用檔案內容重新建一棵樹
    run(`從 ${file.name} 建立樹（${values.length} 個值）`, () => {
      for (const v of values) tree.insert(v);
    });
  });

  /* ---------- 其他按鈕 ---------- */

  // 隨機產生 10 個不重複的數，並自動插入
  $('btnRandom').addEventListener('click', () => {
    const set = new Set();
    while (set.size < 10) set.add(1 + Math.floor(Math.random() * 99));
    const values = [...set];
    buildTree(values, `隨機插入：${values.join(', ')}`);
    notice('已用 10 個隨機數建立新的樹，按「⏮ 重新開始」可以看插入過程');
  });

  // 固定測資：一鍵插入
  const SAMPLE = [50, 30, 70, 20, 40, 60, 80];
  $('btnSample').addEventListener('click', () => {
    buildTree(SAMPLE, `插入測資：${SAMPLE.join(', ')}`);
  });

  $('btnClear').addEventListener('click', () => {
    tree = new MyTree();
    run('清空樹', () => {});
  });

  if (typeof runDemo === 'function') {
    $('btnDemo').addEventListener('click', () => {
      rec.begin('示範');
      try {
        runDemo();
      } catch (err) {
        console.error(err);
        rec.fail(`⚠ ${err.message}`);
      }
      rec.record(tree.root, '示範結束，畫面回到你自己的樹（示範不會改動它）。');
      viz.load(rec.steps, '示範：rec.record() 的效果');
    });
  } else {
    $('btnDemo').hidden = true;         // 刪掉 demo.js 時按鈕自動隱藏
  }

  // 點節點 → 把值填進輸入框（選搜尋目標、要刪除的節點）
  $('canvas').addEventListener('click', (ev) => {
    const g = ev.target.closest('g.node');
    if (!g || g.classList.contains('removed')) return;
    $('valueInput').value = g.getAttribute('data-value');
    $('valueInput').focus();
  });

  /* ---------- 一開始的畫面 ---------- */
  rec.begin('');
  rec.record(tree.root, '樹目前是空的。在左邊輸入數值後按「插入」，或先按「看示範」了解畫面怎麼運作。');
  viz.load(rec.steps, '');
})();
