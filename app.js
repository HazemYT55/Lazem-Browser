// Lazem Browser - نسخة الويب (بدون Electron)
// صفحة بسيطة: تابات + عنوان داخلي lazem:// + بحث + اختصارات + تحكم في المكان والحجم

const ENGINES = [
  { id: 'google',     name: 'Google',     url: 'https://www.google.com/search?q=' },
  { id: 'bing',       name: 'Bing',       url: 'https://www.bing.com/search?q=' },
  { id: 'duckduckgo', name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  { id: 'brave',      name: 'Brave',      url: 'https://search.brave.com/search?q=' },
  { id: 'yahoo',      name: 'Yahoo',      url: 'https://search.yahoo.com/search?p=' },
  { id: 'yandex',     name: 'Yandex',     url: 'https://yandex.com/search/?text=' },
  { id: 'baidu',      name: 'Baidu',      url: 'https://www.baidu.com/s?wd=' },
  { id: 'ecosia',     name: 'Ecosia',     url: 'https://www.ecosia.org/search?method=index&q=' },
  { id: 'startpage',  name: 'Startpage',  url: 'https://www.startpage.com/sp/search?query=' },
  { id: 'perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai/search?q=' },
  { id: 'chatgpt',    name: 'ChatGPT',    url: 'https://chatgpt.com/?q=' },
];

const PAGES = { newtab: 'lazem://newtab', settings: 'lazem://settings' };

const DEF = {
  tabs: [{ id: 1, page: 'newtab' }],
  active: 1, nextId: 2,
  engine: 'google',
  layout: { x: null, y: null, scale: 100, bg: '#0f172a' },
  cuts: [], // اختصارات المواقع: {name, url}
  lastErr: '',
};
const KEY = 'lazem-web-v2';

let S;
try { S = { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
catch (e) { S = JSON.parse(JSON.stringify(DEF)); }
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const $ = id => document.getElementById(id);
const cur = () => S.tabs.find(t => t.id === S.active) || S.tabs[0];

// وسيلة معاينة بالرابط (للقطات المراجعة): ?tabs=3&active=2&engine=brave&x=60&y=90&page=settings
const QP = new URLSearchParams(location.search);
if (QP.has('tabs')) {
  const n = Math.max(1, Math.min(8, +QP.get('tabs') || 1));
  S.tabs = Array.from({ length: n }, (_, i) => ({ id: i + 1, page: 'newtab' }));
  S.nextId = n + 1; S.active = Math.max(1, Math.min(n, +QP.get('active') || 1));
}
if (QP.has('engine') && ENGINES.some(e => e.id === QP.get('engine'))) S.engine = QP.get('engine');
if (QP.has('x') && QP.has('y')) { S.layout.x = +QP.get('x'); S.layout.y = +QP.get('y'); }
if (QP.has('page')) cur().page = QP.get('page');
if (QP.has('err')) S.lastErr = QP.get('err');
if (QP.has('modal')) addEventListener('load', () => { $('modal').hidden = false; });
if (QP.has('cuts')) {
  try { S.cuts = JSON.parse(decodeURIComponent(QP.get('cuts'))); } catch (e) {}
}

/* العنوان الداخلي */
function addrOf(tab) {
  return tab.page === 'error' ? S.lastErr : (PAGES[tab.page] || PAGES.newtab);
}
function tabTitle(tab) {
  return tab.page === 'settings' ? 'الإعدادات' : 'تاب ' + tab.id;
}
function setPage(page, bad) {
  cur().page = page;
  if (page === 'error') S.lastErr = bad || 'lazem://';
  save(); render();
}

/* التابات */
function renderTabs() {
  const box = $('tabs'); box.innerHTML = '';
  S.tabs.forEach(t => {
    const d = document.createElement('div');
    d.className = 'tab' + (t.id === S.active ? ' on' : '');
    const name = document.createElement('span'); name.textContent = tabTitle(t);
    const x = document.createElement('b'); x.textContent = '×'; x.title = 'قفل التاب';
    d.append(name, x);
    d.onclick = () => { S.active = t.id; save(); render(); };
    x.onclick = e => {
      e.stopPropagation();
      S.tabs = S.tabs.filter(v => v.id !== t.id);
      if (!S.tabs.length) S.tabs = [{ id: S.nextId++, page: 'newtab' }];
      if (S.active === t.id) S.active = S.tabs[S.tabs.length - 1].id;
      save(); render();
    };
    box.appendChild(d);
  });
}
$('newtab').onclick = () => {
  const t = { id: S.nextId++, page: 'newtab' };
  S.tabs.push(t); S.active = t.id; save(); render();
};

/* الصفحات */
function renderPages() {
  const p = cur().page;
  $('page-newtab').hidden = p !== 'newtab';
  $('page-settings').hidden = p !== 'settings';
  $('page-error').hidden = p !== 'error';
  if (p === 'error') $('erraddr').textContent = S.lastErr;
  if (document.activeElement !== $('addr')) $('addr').value = addrOf(cur());
}

/* شريط العنوان: lazem:// للصفحات الداخلية، وغيره بحث/موقع حقيقي */
$('addr').addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const v = $('addr').value.trim(); if (!v) return;
  if (/^lazem:\/\//i.test(v)) {
    const name = v.replace(/^lazem:\/\//i, '').toLowerCase().replace(/\/.*$/, '');
    if (name === 'newtab' || name === 'settings') setPage(name);
    else setPage('error', v);
  } else {
    openExternal(v);
    $('addr').value = addrOf(cur());
  }
});

/* محركات البحث */
function renderEngines() {
  const box = $('engines'); box.innerHTML = '';
  ENGINES.forEach(e => {
    const b = document.createElement('button');
    b.className = 'eng' + (e.id === S.engine ? ' on' : '');
    b.textContent = e.name;
    b.onclick = () => { S.engine = e.id; save(); renderEngines(); };
    box.appendChild(b);
  });
}

/* فتح موقع أو بحث في تاب حقيقي جديد من المتصفح */
function openExternal(q) {
  q = (q || '').trim(); if (!q) return;
  let url;
  if (/^https?:\/\//i.test(q)) url = q;
  else if (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(q)) url = 'https://' + q;
  else {
    const e = ENGINES.find(v => v.id === S.engine) || ENGINES[0];
    url = e.url + encodeURIComponent(q);
  }
  window.open(url, '_blank', 'noopener');
}
$('go').onclick = () => openExternal($('q').value);
$('q').addEventListener('keydown', e => { if (e.key === 'Enter') openExternal($('q').value); });

/* الاختصارات */
function renderCuts() {
  const box = $('cuts'); box.innerHTML = '';
  S.cuts.forEach((c, i) => {
    const a = document.createElement('div'); a.className = 'cut';
    const ic = document.createElement('i'); ic.textContent = (c.name[0] || '•');
    const nm = document.createElement('span'); nm.textContent = c.name;
    const x = document.createElement('b'); x.textContent = '×'; x.title = 'حذف الاختصار';
    a.append(ic, nm, x);
    a.onclick = () => window.open(c.url, '_blank', 'noopener');
    x.onclick = e => { e.stopPropagation(); S.cuts.splice(i, 1); save(); renderCuts(); };
    box.appendChild(a);
  });
  const add = document.createElement('div'); add.className = 'cut add';
  add.innerHTML = '<i>+</i><span>إضافة</span>';
  add.onclick = () => { $('modal').hidden = false; $('cutname').value = ''; $('cuturl').value = ''; $('cutname').focus(); };
  box.appendChild(add);
}
$('cutcancel').onclick = () => { $('modal').hidden = true; };
$('cutok').onclick = () => {
  const name = $('cutname').value.trim();
  let url = $('cuturl').value.trim();
  if (!name || !url) return;
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  try { new URL(url); } catch (e) { $('cuturl').focus(); return; }
  S.cuts.push({ name, url }); save();
  $('modal').hidden = true; renderCuts();
};
$('cuturl').addEventListener('keydown', e => { if (e.key === 'Enter') $('cutok').click(); });

/* السحب: المستخدم يحط العناصر في أي مكان يريحه */
const panel = $('panel');
function applyLayout() {
  document.body.style.background = S.layout.bg;
  panel.style.zoom = S.layout.scale / 100;
  if (S.layout.x !== null && S.layout.y !== null) {
    panel.style.right = 'auto'; panel.style.transform = 'none';
    panel.style.left = S.layout.x + 'px'; panel.style.top = S.layout.y + 'px';
  }
}
let drag = null;
$('grip').addEventListener('pointerdown', e => {
  const r = panel.getBoundingClientRect();
  drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
  $('grip').setPointerCapture(e.pointerId);
});
$('grip').addEventListener('pointermove', e => {
  if (!drag) return;
  const x = Math.max(0, Math.min(innerWidth - 80, e.clientX - drag.dx));
  const y = Math.max(84, Math.min(innerHeight - 60, e.clientY - drag.dy));
  panel.style.right = 'auto'; panel.style.transform = 'none';
  panel.style.left = x + 'px'; panel.style.top = y + 'px';
  S.layout.x = x; S.layout.y = y;
});
$('grip').addEventListener('pointerup', () => { drag = null; save(); });

/* الإعدادات */
$('gear').onclick = () => setPage(cur().page === 'settings' ? 'newtab' : 'settings');
$('scale').oninput = e => { S.layout.scale = +e.target.value; save(); applyLayout(); };
$('bg').oninput = e => { S.layout.bg = e.target.value; save(); applyLayout(); };
$('reset').onclick = () => {
  S.layout = { ...DEF.layout };
  panel.style.left = 'auto'; panel.style.top = '150px';
  panel.style.right = '50%'; panel.style.transform = 'translateX(50%)';
  $('scale').value = 100; $('bg').value = DEF.layout.bg;
  save(); applyLayout();
};

function render() { renderTabs(); renderPages(); renderEngines(); renderCuts(); applyLayout(); }

/* تشغيل */
$('scale').value = S.layout.scale;
$('bg').value = S.layout.bg;
render();
