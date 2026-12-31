(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
root.classList.add('js');
let paused = still.matches;

/* הדמות: מספר הפריימים והקצב הם מקובצי ה־json הרשמיים */
const POSES = { idle:[700,700,500,110,600,700], wave:[...Array(12).fill(140),500,400], laptop:[900,700,110,800], think:[600,600,250,600], excited:[130,130,130,130,400], bug:[280,280,280,280] };
const seen = new WeakSet();
const eye = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
const frame = (el, i) => el.style.backgroundPosition = `${-i * 52 * parseFloat(getComputedStyle(el).getPropertyValue('--s'))}px 0`;
function pose(el, name) { el.dataset.pose = name; el.style.backgroundImage = `url(assets/char/${name}.png)`; el._f = 0; frame(el, 0); }
$$('.me').forEach(el => {
  pose(el, el.dataset.pose); eye.observe(el);
  const tick = () => { const t = POSES[el.dataset.pose]; if (!paused && seen.has(el)) { el._f = (el._f + 1) % t.length; frame(el, el._f); } setTimeout(tick, t[el._f]); };
  setTimeout(tick, 400 + Math.random() * 600);
});
addEventListener('resize', () => $$('.me').forEach(el => frame(el, el._f)));

/* המילה המתחלפת */
const words = ['כפתור', 'טופס', 'קישור', 'מסך']; let w = 0;
setInterval(() => { if (paused || document.hidden) return; w = (w + 1) % words.length; const s = document.createElement('span'); s.textContent = words[w]; $('.rotate span').replaceWith(s); }, 1700);

const pauseBtn = $('.pause');
const setPaused = v => { paused = v; root.classList.toggle('paused', v); pauseBtn.setAttribute('aria-pressed', v); };
pauseBtn.onclick = () => setPaused(!paused); if (paused) setPaused(true);

/* תפריט */
const nav = $('#nav'), burger = $('.burger'), veil = $('.veil'), behind = $$('.skip,main,footer,.wa');
const menu = o => { nav.classList.toggle('open', o); root.classList.toggle('menu-open', o); veil.hidden = !o; burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'סגירת תפריט' : 'פתיחת תפריט'); behind.forEach(e => e.inert = o); if (o) $('a', nav).focus(); };
burger.onclick = () => menu(!nav.classList.contains('open')); veil.onclick = () => menu(false);
nav.onclick = e => e.target.closest('a') && menu(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

/* כל כפתור שמוביל לטופס ממלא את הנושא */
const form = $('.form');
const go = el => { el.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); const h = $('h2', el); h.tabIndex = -1; h.focus({ preventScroll: true }); };
document.addEventListener('click', e => { const t = e.target.closest('[data-topic]'); if (t) form.topic.value = t.dataset.topic; });
const askInput = $('.ask-box input'), askBtn = $('.ask-box button');
askInput.oninput = () => askBtn.disabled = !askInput.value.trim();
function route(text, chip) {
  if (/מדריכ|ללמוד|HeyGen/i.test(text)) return go($('#guides'));
  form.topic.value = /חנות|מוצר|סליקה/.test(text) ? 'חנות אונליין' : /נחיתה/.test(text) ? 'דף נחיתה' : /אוטומצ|וואטסאפ|חיבור/.test(text) ? 'אתר עם אוטומציות' : 'משהו אחר';
  if (!chip) form.msg.value = text; go($('#contact'));
}
$('.ask-box').onsubmit = e => { e.preventDefault(); const t = askInput.value.trim(); if (t) route(t); };
$$('.chips button').forEach(b => b.onclick = () => route(b.textContent, true));

/* הטופס פותח וואטסאפ עם הפרטים כתובים. שום דבר לא נשמר באתר, והלקוח לוחץ שם על שליחה */
form.onsubmit = e => { e.preventDefault();
  const note = $('.note'), miss = ['name', 'phone'].map(n => $(`input[name=${n}]`, form)).filter(i => { const x = !i.value.trim(); i.setAttribute('aria-invalid', x); return x; });
  if (miss.length) { note.textContent = 'חסר לי שם או טלפון.'; return miss[0].focus(); }
  const v = n => form.elements[n].value.trim();
  const text = ['היי איליי, הגעתי מהאתר.', ...[['שם', 'name'], ['טלפון', 'phone'], ['מה בונים', 'topic'], ['מייל', 'email'], ['על העסק', 'msg']].filter(([, n]) => v(n)).map(([t, n]) => `${t}: ${v(n)}`)].join('\n');
  const url = 'https://wa.me/972509700059?text=' + encodeURIComponent(text);
  const again = Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener', textContent: 'לא נפתח? לחצו כאן' });
  note.replaceChildren('הפרטים מחכים לכם בוואטסאפ. נשאר רק ללחוץ שם על שליחה. ', again);
  const tab = window.open(url, '_blank'); if (tab) tab.opener = null; else location.href = url; };

/* פס רץ */
const items = ['כפתורים', 'טפסים', 'קישורים', 'מסכים', 'נראות'];
$('.track').innerHTML = [0, 1].map(k => `<div style="display:flex"${k ? ' aria-hidden="true"' : ''}>${[...items, ...items].map((t, i) => `<span${i >= items.length ? ' aria-hidden="true"' : ''}>${t}</span>`).join('')}</div>`).join('');

/* גשם של בדיקות בכרטיס האוטומציות */
const cv = $('.c3 canvas'), cx = cv.getContext('2d'), G = '✓אבגדהו0123456789✓זחטיכלמ'; let cols = [];
const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); cv.width = r.width * d; cv.height = r.height * d; cx.setTransform(d, 0, 0, d, 0, 0); cols = Array.from({ length: 9 }, (_, i) => ({ x: 14 + i * r.width * .062, y: Math.random() * r.height, v: .5 + Math.random() * .8 })); };
const rain = () => { const h = cv.clientHeight; cx.clearRect(0, 0, cv.clientWidth, h); cx.font = '500 13px Fredoka'; cols.forEach(c => { for (let k = 0; k < 7; k++) { const y = c.y - k * 18; if (y < 130) continue; cx.fillStyle = `rgba(184,55,28,${.75 - k * .1})`; cx.fillText(G[(Math.floor(c.y / 18) + k * 5 + Math.floor(c.x)) % G.length], c.x, y); } c.y = c.y > h + 130 ? 110 : c.y + c.v; }); };
size(); addEventListener('resize', size); rain();
(function loop() { if (!paused && seen.has($('.c3 .me'))) rain(); requestAnimationFrame(loop); })();

/* הופעה בגלילה */
$$('.card,.post,.start h2,.guides .row,.video>*,.follow .wrap>*:not(.phone),.contact>*,.portrait').forEach((el, i) => { el.classList.add('rv'); if (el.matches('.card,.post')) el.style.setProperty('--rd', `${(i % 3) * .08}s`); });
const show = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; show.unobserve(e.target); if (e.target.matches('.talk')) setTimeout(() => e.target.classList.add('on'), still.matches ? 0 : 1100); else { e.target.classList.add('on'); setTimeout(() => e.target.classList.remove('rv', 'on'), 1300); } }), { threshold: .12 });
$$('.rv,.talk').forEach(el => show.observe(el));
// כפתור הוואטסאפ: במחשב מופיע אחרי הפתיחה. בטלפון רק כשגוללים למעלה, ולא ליד הטופס והסיום, שם כבר יש קישור לוואטסאפ
const phone = matchMedia('(max-width: 959px)'), hero = $('.hero'), near = new Set();
let lastY = scrollY, up = false;
const wa = () => $('.wa').classList.toggle('on', phone.matches ? up && !near.size : !near.has(hero));
const zone = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? near.add(e.target) : near.delete(e.target)); wa(); });
$$('.hero,#contact,#contact~section,footer').forEach(el => zone.observe(el));
addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - lastY) < 8) return; up = y < lastY; lastY = y; wa(); }, { passive: true });
phone.addEventListener('change', () => { menu(false); wa(); });

/* וידאו */
$('.cover').onclick = e => { e.currentTarget.remove(); $('.player video').play(); };

/* מצב בדיקה: סיור אוטומטי שבודק באמת כל מקטע: לכל קישור יש יעד, וכל התמונות נטענו */
const sw = $('#tour'), say = $('.tester p'), tester = $('.tester .me'), IDLE = say.textContent; let timer, live = false;
const count = (n, one, many) => n === 1 ? one : `${n} ${many}`;
function check(sec) {
  const links = $$('a', sec), imgs = $$('img', sec), forms = $$('form', sec);
  const bad = links.filter(a => { const h = a.getAttribute('href') || ''; return h.startsWith('#') ? !document.getElementById(h.slice(1)) : !URL.canParse(h); }).length + imgs.filter(i => !(i.complete && i.naturalWidth)).length + forms.filter(f => $$('input,select,textarea', f).some(x => !x.labels.length)).length;
  return { links: links.length, imgs: imgs.length, forms: forms.length, bad };
}
const found = r => [[r.links, 'קישור אחד', 'קישורים'], [r.imgs, 'תמונה אחת', 'תמונות'], [r.forms, 'טופס אחד', 'טפסים']].filter(x => x[0]).map(x => count(...x)).join(', ').replace(/, ([^,]*)$/, (_, x) => (/^\d/.test(x) ? ' ו־' : ' ו') + x);
function stop() { clearTimeout(timer); live = false; sw.checked = false; root.classList.remove('touring'); pose(tester, 'laptop'); say.textContent = IDLE; }
function start() {
  live = true; root.classList.add('touring'); say.textContent = 'רגע, אני עובר על הכול.'; const secs = $$('[data-name]'), sum = { links: 0, imgs: 0, forms: 0, bad: 0 }; let i = 0;
  const step = () => {
    if (!live) return; const s = secs[i++];
    if (!s) { pose(tester, sum.bad ? 'bug' : 'excited'); say.textContent = sum.bad ? `מצאתי ${count(sum.bad, 'תקלה אחת', 'תקלות')}.` : `זהו. בדקתי ${found(sum)}, ולא מצאתי תקלה.\nככה אני אבדוק גם את שלכם.`; timer = setTimeout(stop, 7000); return; }
    s.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); const r = check(s); for (const k in sum) sum[k] += r[k]; pose(tester, r.bad ? 'bug' : 'laptop');
    say.textContent = `${s.dataset.name}\n${found(r)} ${r.bad ? '· יש תקלה' : '✓'}`;
    timer = setTimeout(step, 3200);
  };
  timer = setTimeout(step, 700);
}
sw.onchange = () => sw.checked ? start() : stop();
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, e => { if (live && (e.key === 'Escape' || !e.target.closest?.('.tour label'))) stop(); }, { passive: true }));
})();
