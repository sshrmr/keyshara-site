// Keyshara — сайт. Тексты лежат в i18n/<код>.json, список языков — i18n/languages.json.
// Новый язык: положить i18n/<код>.json и дописать код в AVAILABLE.
// В каждом файле "_sticky" — короткие предлоги/союзы этого языка (см. typo).
const AVAILABLE = [
  'en', 'ru', 'kk', 'uk', 'uz', 'es', 'de', 'fr', 'zh', 'ja', 'ko', 'pt', 'tr', 'pl',
  'it', 'nl', 'ar', 'hi', 'id', 'vi', 'sv', 'fi', 'ca', 'he', 'el', 'ms', 'cs', 'ro',
  'da', 'hu', 'ta', 'nb', 'th', 'ur', 'hr', 'bg', 'lt', 'ml', 'cy', 'sk', 'te', 'fa',
  'lv', 'bn', 'sr', 'az', 'sl', 'kn', 'et', 'mk', 'eu', 'is', 'hy', 'ne', 'mn', 'bs',
  'sq', 'sw', 'gl', 'mr', 'pa', 'si', 'km', 'sn', 'yo', 'so', 'af', 'ka', 'be', 'tg',
  'sd', 'gu', 'am', 'lo', 'ht', 'ps', 'tk', 'my', 'fil', 'mg', 'as', 'tt', 'ln', 'ha',
  'jv', 'su',
];
const TOP = ['en', 'ru', 'kk']; // первыми в списке языков
const RTL = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'yi', 'ug']);

// Ссылки на скачивание. Пока ссылки нет (null) — кнопка с пометкой «Скоро».
// Прямые файлы — в выпусках GitHub: …/releases/latest/download/<файл>
// всегда отдаёт последнюю версию и сразу начинает скачивание.
const FILES = 'https://github.com/sshrmr/keyshara-site/releases/latest/download/';
const STORES = [
  // iPhone — пока через Sideloadly: кнопка не качает файл, а открывает
  // инструкцию #iosModal (там ссылки на Sideloadly и Keyshara.ipa).
  { icon: 'i-apple', top: null, name: 'iOS', subKey: 'iosSub', url: null, open: 'iosModal' },
  // Mac — файл .dmg с сайта (без App Store), после нажатия — подсказка #macModal.
  { icon: 'i-apple', top: null, name: 'macOS', sub: '.dmg', url: FILES + 'Keyshara.dmg', hint: 'macModal' },
];
const DIRECT = [
  { icon: 'i-android', top: null, name: 'Android', sub: '.apk', url: FILES + 'Keyshara.apk', hint: 'apkModal' },
  // hint — какое окно-подсказку показать после нажатия: предупреждения Android (#apkModal) или Windows (#dlModal).
  // Windows — меню из двух вариантов: Microsoft Store или установщик с сайта.
  { icon: 'i-windows', top: null, name: 'Windows', menu: [
    { icon: 'i-store', key: 'winStore', url: 'https://apps.microsoft.com/detail/9NTXQT4LBZKJ', blank: true },
    { icon: 'i-download', key: 'winExe', url: FILES + 'Keyshara-Setup.exe', hint: 'dlModal' },
  ] },
];

let T = {};
let languages = [];
let lang = 'en';

const $ = (s) => document.querySelector(s);

// У каждого языка свой адрес: английский — keyshara.com/, остальные — /ru/, /kk/…
// (страницы собирает tools/build_langs.py, текст в них уже вписан — для поиска).
const PAGE = document.documentElement.dataset.lang || null; // null — главная (английская)
const pageUrl = (code) => (code === 'en' ? '/' : `/${code}/`) + location.hash;

function pickLanguage() {
  if (PAGE) return PAGE;
  const url = new URLSearchParams(location.search).get('lang');
  const saved = localStorage.getItem('lang');
  const wanted = [url, saved, ...(navigator.languages || [navigator.language])].filter(Boolean);
  for (const w of wanted) {
    let code = w.toLowerCase().split('-')[0];
    code = { tl: 'fil', no: 'nb', nn: 'nb', iw: 'he', in: 'id', jw: 'jv' }[code] || code;
    if (AVAILABLE.includes(code)) return code;
  }
  return 'en';
}

async function load(code) {
  let res = await fetch(`/i18n/${code}.json`, { cache: 'no-cache' }); // всегда свежие тексты
  if (!res.ok && code !== 'en') { code = 'en'; res = await fetch('/i18n/en.json', { cache: 'no-cache' }); }
  T = await res.json();
  lang = code;
  render();
}

// Кнопка с выпадающим меню (Windows): под ней — список вариантов.
function menuButton(b) {
  const wrap = document.createElement('div');
  wrap.className = 'store-wrap';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'store';
  btn.setAttribute('aria-haspopup', 'true');
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = `<svg><use href="#${b.icon}"/></svg><span><b></b></span><svg class="chev"><use href="#i-chev"/></svg>`;
  btn.querySelector('b').textContent = b.name;
  const menu = document.createElement('div');
  menu.className = 'store-menu';
  menu.hidden = true;
  // Стрелка — два значка (вниз/вверх), без поворота через transform:
  // в Safari поворот ломает размытое пятно на фоне нижнего блока.
  const show = (open) => {
    menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); wrap.classList.toggle('open', open);
    btn.querySelector('.chev use').setAttribute('href', open ? '#i-chev-up' : '#i-chev');
  };
  for (const m of b.menu) {
    const a = document.createElement('a');
    a.href = m.url;
    if (m.blank) { a.target = '_blank'; a.rel = 'noopener'; }
    a.innerHTML = `<svg><use href="#${m.icon}"/></svg><span></span>`;
    a.querySelector('span').textContent = T[m.key];
    a.addEventListener('click', () => {
      show(false);
      if (m.hint) setTimeout(() => { $('#' + m.hint).hidden = false; }, 400);
    });
    menu.append(a);
  }
  btn.addEventListener('click', (e) => { e.stopPropagation(); show(menu.hidden); });
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) show(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') show(false); });
  wrap.append(btn, menu);
  return wrap;
}

function storeButton(b) {
  if (b.menu) return menuButton(b);
  const a = document.createElement(b.url ? 'a' : b.open ? 'button' : 'div');
  a.className = 'store' + (b.url || b.open ? '' : ' soon');
  if (b.open) { a.type = 'button'; a.addEventListener('click', () => { $('#' + b.open).hidden = false; }); }
  if (b.url) a.href = b.url;
  // Подпись («Скоро», .apk, .exe) — под названием системы. Над ним — только
  // «Загрузите в» у кнопок магазинов, когда появится ссылка.
  const above = b.url && b.top;
  a.innerHTML = `<svg><use href="#${b.icon}"/></svg><span>${above ? '<small></small><b></b>' : '<b></b><small></small>'}</span>`;
  // Пока ссылки нет — вместо «Загрузите в» пишем «Скоро».
  a.querySelector('small').textContent = b.subKey ? T[b.subKey] : !b.url ? T.soon : b.top ? T[b.top] : b.sub;
  a.querySelector('b').textContent = b.name;
  // Файл скачивается как обычно, а поверх страницы — подсказка.
  if (b.url && b.hint) a.addEventListener('click', () => setTimeout(() => { $('#' + b.hint).hidden = false; }, 400));
  return a;
}

// Типографика:
// · короткие слова (предлоги, союзы: «и», «в», «на», «a», «to»…) не висят
//   в конце строки — склеиваем их со следующим словом неразрывным пробелом;
// · тире не начинает строку — приклеиваем к предыдущему слову;
// · последнее слово не остаётся одно на строке.
// Предлоги, союзы и частицы, которые не должны висеть в конце строки.
// Однобуквенные слова (в любом языке) — всегда.
const STICKY = new Set([
  'во', 'ко', 'со', 'об', 'от', 'до', 'из', 'за', 'по', 'на', 'не', 'ни', 'но', 'да',
  'для', 'без', 'под', 'над', 'при', 'про', 'или', 'что', 'как', 'чем', 'все', 'всё',
  'an', 'to', 'of', 'in', 'on', 'at', 'by', 'or', 'if', 'is', 'it', 'the', 'and', 'for',
]);
function typo(s) {
  const sticky = new Set(T._sticky || []);
  let out = s.replace(/ (—|–)/g, ' $1');
  // дважды — для цепочек вроде «и в», «и на»
  for (let k = 0; k < 2; k++) {
    out = out.replace(/(^|[\s («“"])([\p{L}\p{M}]{1,3}) /gu, (m, pre, w) =>
      w.length === 1 || STICKY.has(w.toLowerCase()) || sticky.has(w.toLowerCase()) ? `${pre}${w} ` : m);
  }
  // Последнее слово — не одно на строке. Если оно уже склеено с предлогом
  // («на устройстве»), больше ничего не клеим, иначе получится длинный
  // неразрывный кусок, который не влезет в строку.
  const i = out.lastIndexOf(' ');
  if (i > 0 && !out.slice(i + 1).includes('\u00a0') && out.trim().split(/\s+/).length >= 4) {
    out = out.slice(0, i) + '\u00a0' + out.slice(i + 1);
  }
  return out;
}

// Заголовок раздела: если не влез в одну строку — курсивная часть уходит
// на свою строку целиком («Три шага» / «к уверенному выступлению»).
function splitHeadings() {
  document.querySelectorAll('.section h2, .download h2').forEach((h) => {
    h.classList.remove('split');
    const line = parseFloat(getComputedStyle(h).lineHeight) || 40;
    if (h.getBoundingClientRect().height > line * 1.5) h.classList.add('split');
  });
}
// «Говорите свободно.» держим в одну строку, но если на этом языке
// не помещается — разрешаем перенос.
function fitHero() {
  const span = $('.hero h1 > span');
  span.classList.remove('wrap');
  if (span.getBoundingClientRect().width > span.parentElement.clientWidth + 1) span.classList.add('wrap');
}
function fitNav() {
  const nav = $('.nav'), inner = $('.nav-in');
  nav.classList.remove('tight');
  if (inner.scrollWidth > inner.clientWidth + 1) nav.classList.add('tight');
}
addEventListener('resize', () => { splitHeadings(); hugBoxes(); fitNav(); fitHero(); });

// Плашки «Вы говорите» / «Keyshara находит»: ширина — по самой длинной строке
// текста, чтобы справа не оставалось пустого места (CSS так не умеет, когда
// текст переносится).
function hugBoxes() {
  // Плашки с текстом, который может переноситься: ширина — по самой длинной
  // строке, справа отступ как слева.
  document.querySelectorAll('.say, .found, .chip').forEach((box) => {
    box.style.width = '';
    const parts = box.classList.contains('chip')
      ? [box.querySelector('span:last-child')]
      : [box.querySelector('small'), box.querySelector('small + *')];
    let right = 0;
    for (const el of parts) {
      if (!el) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      for (const r of range.getClientRects()) right = Math.max(right, r.right);
    }
    if (!right) return;
    const pad = parseFloat(getComputedStyle(box).paddingRight);
    const border = parseFloat(getComputedStyle(box).borderRightWidth) || 0;
    box.style.width = `${Math.ceil(right - box.getBoundingClientRect().left + pad + border) + 2}px`;
  });
}

function render() {
  document.documentElement.lang = lang;
  document.documentElement.dir = RTL.has(lang) ? 'rtl' : 'ltr';
  document.title = T.metaTitle;
  document.querySelector('meta[name=description]').content = T.metaDescription;
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = typo(T[el.dataset.t] ?? ''); });
  document.querySelectorAll('[data-t-placeholder]').forEach((el) => { el.placeholder = T[el.dataset.tPlaceholder] ?? ''; });
  document.querySelectorAll('[data-stores]').forEach((box) => {
    // На первом экране — все четыре: App Store, Mac (.dmg), Android, Windows.
    const list = box.dataset.stores === 'all' ? [...STORES, ...DIRECT] : STORES;
    box.replaceChildren(...list.map(storeButton));
  });
  const me = languages.find((l) => l[0] === lang);
  $('#langCode').textContent = lang.toUpperCase();
  $('#langName').textContent = me ? me[1] : lang;
  const min = new Intl.NumberFormat(lang, { style: 'unit', unit: 'minute', unitDisplay: 'short' });
  $('#readTime').textContent = `· ~${min.format(2)}`;
  const paragraphs = T.demoBody.split('\n\n');
  $('#foundText').textContent = typo(paragraphs[2] || paragraphs[0]);
  splitHeadings();
  fitNav();
  fitHero();
  requestAnimationFrame(hugBoxes);
  demo.start(paragraphs);
  mini.start(paragraphs[1] || paragraphs[0]);
}

function segments(p) {
  if (typeof Intl.Segmenter !== 'function') {
    return p.split(/(\s+)/).map((t) => ({ text: t, word: !!t.trim() }));
  }
  const out = [];
  for (const s of new Intl.Segmenter(lang, { granularity: 'word' }).segment(p)) {
    // Знаки препинания приклеиваем к предыдущему слову, как в приложении.
    const last = out[out.length - 1];
    if (!s.isWordLike && s.segment.trim() && last && last.word) last.text += s.segment;
    else out.push({ text: s.segment, word: !!s.isWordLike });
  }
  return out;
}

// Текст, по которому «идёт» подсветка — как на экране выступления.
function tracker(box, { follow, step, wordsLimit }) {
  let timer = null;
  return {
    start(paragraphs) {
      clearTimeout(timer);
      box.replaceChildren();
      box.style.transform = '';
      const hl = document.createElement('span');
      hl.className = 'hl';
      box.appendChild(hl);
      const words = [];
      const marks = [];
      for (const p of Array.isArray(paragraphs) ? paragraphs : [paragraphs]) {
        const el = document.createElement('p');
        // Слова — через Intl.Segmenter: так и японский, тайский, китайский
        // (без пробелов) подсвечиваются по словам, а не целыми фразами.
        const parts = segments(p);
        let count = 0;
        for (const { text: part, word } of parts) {
          if (!word) {
            // Тире и открывающие кавычки тускнеют вместе со следующим словом.
            if (!part.trim()) { el.append(part); continue; }
            const m = document.createElement('span');
            m.className = 'w';
            m.textContent = part;
            m.dataset.next = words.length;
            el.appendChild(m);
            marks.push(m);
            continue;
          }
          if (wordsLimit && count >= wordsLimit) break;
          const w = document.createElement('span');
          w.className = 'w';
          w.textContent = part;
          el.appendChild(w);
          words.push(w);
          count++;
        }
        box.appendChild(el);
      }
      let i = 0;
      const tick = () => {
        if (i >= words.length) {
          timer = setTimeout(() => this.start(paragraphs), 2200);
          return;
        }
        const w = words[i];
        words.forEach((x, k) => x.classList.toggle('said', k < i));
        marks.forEach((x) => x.classList.toggle('said', +x.dataset.next < i));
        hl.style.left = `${w.offsetLeft - 6}px`;
        hl.style.top = `${w.offsetTop - 1}px`;
        hl.style.width = `${w.offsetWidth + 12}px`;
        hl.style.height = `${w.offsetHeight + 2}px`;
        if (follow) {
          // Текущее слово держится на трети высоты экрана.
          const shift = Math.max(0, w.offsetTop - box.parentElement.clientHeight / 3);
          box.style.transform = `translateY(${-shift}px)`;
        }
        i++;
        // Длинные слова говорятся дольше.
        timer = setTimeout(tick, step + w.textContent.length * 18);
      };
      timer = setTimeout(tick, 600);
    },
  };
}

const demo = tracker($('#demo'), { follow: true, step: 210 });
const mini = tracker($('#mini'), { follow: false, step: 260, wordsLimit: 26 });

// Окно выбора языка: поиск, сверху English, Русский, Қазақша, черта, остальные по алфавиту.
function openLanguages() {
  $('#langModal').hidden = false;
  $('#langSearch').value = '';
  fillLanguages('');
  setTimeout(() => $('#langSearch').focus(), 30);
}
function closeLanguages() { $('#langModal').hidden = true; }

function fillLanguages(query) {
  const q = query.trim().toLowerCase();
  const list = $('#langList');
  list.replaceChildren();
  const ready = languages.filter((l) => AVAILABLE.includes(l[0]));
  const match = (l) => !q || l.some((x) => x.toLowerCase().includes(q));
  const top = TOP.map((c) => ready.find((l) => l[0] === c)).filter(Boolean).filter(match);
  const rest = ready.filter((l) => !TOP.includes(l[0]) && match(l))
    .sort((a, b) => a[1].localeCompare(b[1]));
  const item = (l) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lang-item' + (l[0] === lang ? ' on' : '');
    b.innerHTML = '<span></span><small></small>';
    b.firstChild.textContent = l[1];
    b.lastChild.textContent = l[2] === l[1] ? '' : l[2];
    b.onclick = () => {
      localStorage.setItem('lang', l[0]);
      closeLanguages();
      if (l[0] !== lang) location.href = pageUrl(l[0]);
    };
    return b;
  };
  top.forEach((l) => list.appendChild(item(l)));
  if (top.length && rest.length) {
    const sep = document.createElement('div');
    sep.className = 'lang-sep';
    list.appendChild(sep);
  }
  rest.forEach((l) => list.appendChild(item(l)));
  if (!top.length && !rest.length) {
    const none = document.createElement('div');
    none.className = 'lang-none';
    none.textContent = T.langNone;
    list.appendChild(none);
  }
}

$('#langBtn').onclick = openLanguages;
$('#langBtn2').onclick = openLanguages;
$('#langClose').onclick = closeLanguages;
$('#langModal').onclick = (e) => { if (e.target.id === 'langModal') closeLanguages(); };
$('#langSearch').oninput = (e) => fillLanguages(e.target.value);
const closeDl = () => { $('#dlModal').hidden = true; $('#apkModal').hidden = true; $('#macModal').hidden = true; $('#iosModal').hidden = true; };
for (const id of ['dl', 'apk', 'mac', 'ios']) {
  $(`#${id}Close`).onclick = closeDl;
  $(`#${id}Ok`).onclick = closeDl;
  $(`#${id}Modal`).onclick = (e) => { if (e.target.id === `${id}Modal`) closeDl(); };
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeLanguages(); closeDl(); } });

// Шапка становится светлой, когда уехали с фиолетового экрана.
const nav = $('.nav');
const onScroll = () => {
  const scrolled = scrollY > $('.hero').offsetHeight - 80;
  nav.classList.toggle('scrolled', scrolled);
  document.body.classList.toggle('top', !scrolled); // цвет полосы сверху на iPhone (см. style.css)
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Тема: кнопка луна/солнце. Пока не нажимали — как на устройстве.
const media = matchMedia('(prefers-color-scheme: dark)');
function showTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#themeBtn use').setAttribute('href', dark ? '#o-sun' : '#o-moon');
}
$('#themeBtn').onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  // Совпало с устройством — снова следуем за ним.
  if ((next === 'dark') === media.matches) localStorage.removeItem('theme'); else localStorage.setItem('theme', next);
  showTheme();
};
media.addEventListener('change', (e) => {
  if (localStorage.getItem('theme')) return;
  document.documentElement.dataset.theme = e.matches ? 'dark' : 'light';
  showTheme();
});
showTheme();

$('#year').textContent = new Date().getFullYear();

fetch('/i18n/languages.json', { cache: 'no-cache' })
  .then((r) => r.json())
  .then((list) => { languages = list; })
  .finally(() => {
    const code = pickLanguage();
    // Главная, а человеку нужен другой язык — на страницу этого языка.
    if (!PAGE && code !== 'en') { location.replace(pageUrl(code)); return; }
    load(code);
  });
