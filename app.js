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
document.addEventListener('click', e => { const t = e.target.closest('[data-topic]'); if (t) { form.topic.value = t.dataset.topic; peek(); } });
const askInput = $('.ask-box input'), askBtn = $('.ask-box button');
askInput.oninput = () => askBtn.disabled = !askInput.value.trim();
function route(text, chip) {
  if (/מדריכ|ללמוד|HeyGen/i.test(text)) return go($('#guides'));
  form.topic.value = /[לתי]בדוק|בדיקה ל|בדיקת ה?(אתר|חנות|מערכת)|באג|תקלות/.test(text) ? 'בדיקה לאתר קיים' : /חנות|מוצר|סליקה/.test(text) ? 'חנות אונליין' : /נחיתה/.test(text) ? 'דף נחיתה' : /אוטומצ|וואטסאפ|חיבור/.test(text) ? 'אתר עם אוטומציות' : 'משהו אחר';
  if (!chip) form.msg.value = text; peek(); go($('#contact'));
}
$('.ask-box').onsubmit = e => { e.preventDefault(); const t = askInput.value.trim(); if (t) route(t); };
$$('.chips button').forEach(b => b.onclick = () => route(b.textContent, true));

/* בדיקת הטופס. מחזיר מה לא תקין; show גם מסמן את השדות וכותב למה. מצב בדיקה משתמש באותה פונקציה */
const note = $('.note'), val = n => form.elements[n].value.trim();
const same = s => new Set(s).size < 2, count = (n, one, many) => n === 1 ? one : many.replace('#', n);
/* לכל שדה: '' כשהוא תקין, או משפט שאומר בדיוק מה לא בסדר */
const check = {
  name(v) {
    const abc = (v.match(/\p{L}/gu) || []).join('');
    return !v ? 'חסר לי השם שלכם.' : /\d/.test(v) ? 'שם כותבים באותיות, בלי מספרים.' : /[^\p{L}\p{M}\s'’׳״".,\-־]/u.test(v) ? 'יש כאן סימן שלא שייך לשם.'
      : abc.length < 2 ? 'השם קצר מדי.' : abc.length > 2 && same(abc) ? 'זה לא נראה כמו שם.' : '';
  },
  phone(v) {
    if (!v) return 'חסר לי מספר טלפון.';
    if (/\p{L}/u.test(v)) return 'טלפון כותבים בספרות, בלי אותיות.';
    if (/[^\d\s()+.\-־–]/.test(v) || /\d.*\+/.test(v)) return 'יש כאן סימן שלא שייך למספר.';
    const d = v.replace(/[^\d+]/g, '').replace(/^(\+|00)?9720?(?=\d{8})/, '0');
    if (/^(\+|00)/.test(d)) return /^(\+|00)[1-9]\d{8,14}$/.test(d) ? '' : 'המספר לא שלם.';
    if (!/^0/.test(d)) return 'המספר צריך להתחיל ב־0.';
    if (/^0[16]/.test(d)) return 'הקידומת לא נכונה.';
    const off = d.length - (/^0[57]/.test(d) ? 10 : 9);
    if (off < 0) return count(-off, 'חסרה ספרה אחת.', 'חסרות # ספרות.');
    if (off > 0) return count(off, 'יש ספרה אחת מיותרת.', 'יש # ספרות מיותרות.');
    return same(d.slice(-7)) || /1234567$/.test(d) ? 'המספר הזה לא נראה אמיתי.' : '';
  },
  msg: v => v && same((v.match(/\p{L}/gu) || []).join('')) ? 'לא הבנתי. כתבו כמה מילים, או השאירו ריק.' : '',
};
const TITLES = { name: 'שם', phone: 'טלפון', msg: 'כמה מילים' };
function problems(show) {
  const p = {}; for (const n in check) { const t = check[n](val(n)); if (t) p[n] = t; }
  if (show) {
    for (const n in check) { form.elements[n].setAttribute('aria-invalid', !!p[n]); $('#e-' + n).textContent = p[n] || ''; }
    const bad = Object.keys(p).map(n => TITLES[n]), all = bad.length ? `עוד רגע ממשיכים. צריך לתקן: ${bad.join(', ')}.` : '';
    if (note.textContent !== all) note.textContent = all;
  }
  return p;
}
const message = () => ['היי איליי, הגעתי מהאתר.', ...[['שם', 'name'], ['טלפון', 'phone'], ['במה מדובר', 'topic'], ['פרטים', 'msg']].filter(([, n]) => val(n)).map(([t, n]) => `${t}: ${val(n)}`)].join('\n');

/* ההודעה כמו שהיא תגיע, ליד הטופס. מתעדכנת תוך כדי כתיבה */
const peek = () => $('.peek p').textContent = message();
form.oninput = () => { peek(); if ($('[aria-invalid=true]', form)) problems(true); }; peek();

/* הטופס פותח וואטסאפ עם הפרטים כתובים. שום דבר לא נשמר באתר, והלקוח לוחץ שם על שליחה */
form.onsubmit = e => { e.preventDefault();
  const bad = Object.keys(problems(true)); if (bad.length) return form.elements[bad[0]].focus();
  const url = 'https://wa.me/972509700059?text=' + encodeURIComponent(message());
  const again = Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener', textContent: 'לא נפתח? לחצו כאן' });
  note.replaceChildren('הפרטים מחכים לכם בוואטסאפ. נשאר רק ללחוץ שם על שליחה. ', again);
  const tab = window.open(url, '_blank'); if (tab) tab.opener = null; else location.href = url; };

/* גשם של בדיקות בכרטיס האוטומציות */
const cv = $('.c3 canvas'), cx = cv.getContext('2d'), G = '✓אבגדהו0123456789✓זחטיכלמ'; let cols = [];
const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); cv.width = r.width * d; cv.height = r.height * d; cx.setTransform(d, 0, 0, d, 0, 0); cols = Array.from({ length: 9 }, (_, i) => ({ x: 14 + i * r.width * .062, y: Math.random() * r.height, v: .5 + Math.random() * .8 })); };
const rain = () => { const h = cv.clientHeight; cx.clearRect(0, 0, cv.clientWidth, h); cx.font = '500 13px Fredoka'; cols.forEach(c => { for (let k = 0; k < 7; k++) { const y = c.y - k * 18; if (y < 130) continue; cx.fillStyle = `rgba(184,55,28,${.75 - k * .1})`; cx.fillText(G[(Math.floor(c.y / 18) + k * 5 + Math.floor(c.x)) % G.length], c.x, y); } c.y = c.y > h + 130 ? 110 : c.y + c.v; }); };
size(); addEventListener('resize', size); rain();
(function loop() { if (!paused && seen.has($('.c3 .me'))) rain(); requestAnimationFrame(loop); })();

/* הופעה בגלילה */
$$('.card,.post,.start h2,.guides .row,.follow .wrap>*:not(.phone),.contact>*,.portrait').forEach((el, i) => { el.classList.add('rv'); if (el.matches('.card,.post')) el.style.setProperty('--rd', `${(i % 3) * .08}s`); });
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

/* מצב בדיקה: בדיקה אמיתית של העמוד, בסדר שאיליי בודק: נראות, פלאפון, קישורים, ניסיון להפיל את הטופס, ותהליך שלם.
   שום דבר לא נשלח, ומה שהמבקר כבר הקליד בטופס חוזר למקום */
const sw = $('#tour'), say = $('.tester p'), tester = $('.tester .me'), IDLE = say.textContent, dots = $$('.steps i');
const report = $('.report'), hand = $('.hand'), scan = $('.scan'), mini = $('.mini'), sent = $('.sent');
const fields = [...form.elements].filter(x => x.name); let run = 0, live = false, saved = [];

const isUrl = u => { try { return !!new URL(u); } catch { return false; } };
/* טקסט או כפתור שיוצאים מצידי המסך */
function cut(win) {
  const d = win.document, W = d.documentElement.clientWidth;
  if (d.documentElement.scrollWidth > W + 1) return 'העמוד רחב מהמסך';
  const el = $$('main :is(h2,h3,p,label,.btn,.w)', d).find(e => { const g = d.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > W + 1); });
  return el ? `"${el.innerText.trim().split("\n")[0]}" נחתך בצד` : '';
}
function clean() {
  run++; live = false; sw.checked = false; root.classList.remove('touring'); mini.replaceChildren();
  [scan, mini, sent, hand].forEach(e => e.classList.remove('on')); $$('.tick').forEach(e => e.remove()); $$('.probe').forEach(e => e.classList.remove('probe'));
  saved.forEach(([x, v]) => { x.value = v; x.removeAttribute('aria-invalid'); }); if (saved.length) { note.textContent = ''; $$('.form small').forEach(e => e.textContent = ''); } saved = []; peek();
  dots.forEach(i => i.className = ''); pose(tester, 'laptop'); say.textContent = IDLE;
}
async function start() {
  clean(); report.hidden = true; const id = run; live = sw.checked = true; root.classList.add('touring');
  saved = fields.map(x => [x, x.value]);
  const wait = ms => new Promise((ok, no) => setTimeout(() => id === run ? ok() : no('stop'), ms));
  const calm = still.matches, small = innerWidth < 700, results = [], F = form.elements, send = $('button', form);
  const show = async (el, block = 'center') => { el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block }); let y; do { y = el.getBoundingClientRect().top; await wait(140); } while (Math.abs(el.getBoundingClientRect().top - y) > 1); };
  const point = async (el, tap) => { $$('.probe').forEach(e => e.classList.remove('probe')); let r = el.getBoundingClientRect(); if (r.top < 20 || r.bottom > innerHeight - (small ? 170 : 20)) { await show(el); r = el.getBoundingClientRect(); } hand.classList.add('on'); hand.style.transform = `translate(${r.left + r.width / 2}px,${r.top + r.height * .6}px)`; await wait(430); el.classList.add('probe'); if (tap) { hand.classList.add('tap'); await wait(170); hand.classList.remove('tap'); } };
  const tick = el => { const r = el.getBoundingClientRect(), t = document.createElement('span'); t.className = 'tick'; t.textContent = '✓'; t.style.cssText = `left:${r.left + 14}px;top:${r.top + scrollY + 14}px`; document.body.append(t); };
  const type = async (x, text) => { x.value = ''; for (const c of calm ? [text] : text) { x.value += c; peek(); await wait(65); } };
  const submit = async () => { await point(send, true); return problems(true); };
  /* test מחזיר '' כשהכול תקין, או משפט שמתאר מה קרה */
  const step = async (title, ask, want, test, hold = 1100) => {
    const dot = dots[results.length]; dot.className = 'now'; pose(tester, 'think'); say.textContent = ask;
    const got = await test(); await wait(60); results.push({ title, ask, want, got }); dot.className = got ? 'bad' : 'ok'; pose(tester, got ? 'bug' : 'laptop');
    say.textContent = `${ask}\n${got ? '✗ ' + got : '✓ ' + want}`; await wait(hold);
  };
  /* אותו עמוד בתוך מסך צר. נטען מראש כדי שיהיה מוכן בזמן */
  const w = small ? 320 : 390, h = small ? 568 : 780, k = Math.min(1, (innerWidth - 70) / w, (innerHeight - (small ? 210 : 70)) / h), frame = document.createElement('iframe');
  frame.tabIndex = -1; frame.title = ''; frame.style.cssText = `width:${w}px;height:${h}px;transform:scale(${k})`; mini.style.cssText = `width:${w * k + 16}px;height:${h * k + 16}px`;
  const loaded = new Promise(ok => { frame.onload = ok; setTimeout(ok, 5000); }); frame.src = location.href.split('#')[0]; mini.append(frame);
  try {
    await step('נראות', 'קודם אני מסתכל. משהו נחתך? חסרה תמונה?', 'הכול במקום', async () => {
      await show($('#top'), 'start'); scan.classList.add('on'); const imgs = $$('img'); await Promise.all(imgs.map(i => i.decode().catch(() => 0))); await wait(calm ? 300 : 1700); scan.classList.remove('on');
      const lost = imgs.filter(i => !i.naturalWidth).length; return cut(window) || (lost ? `${lost === 1 ? 'תמונה אחת לא נטענה' : lost + ' תמונות לא נטענו'}` : '');
    });
    await loaded; let inner; try { inner = frame.contentWindow.document.querySelector('.cards') && frame.contentWindow; } catch {} await wait(1);
    if (inner) await step('מסך של פלאפון', small ? 'ועכשיו אותו עמוד, במסך של פלאפון קטן.' : 'ועכשיו אותו עמוד, במסך של פלאפון.', 'גם שם שום דבר לא נחתך', async () => {
      mini.classList.add('on'); await wait(900);
      for (const s of ['#start', '#contact']) { $(s, inner.document).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); await wait(1000); }
      return cut(inner);
    });
    mini.classList.remove('on');
    const links = $$(':is(header,main,footer) a, a.wa');
    await step('קישורים', 'עובר על כל הקישורים. לכולם יש לאן להוביל?', `${links.length} קישורים, ואף אחד לא ריק`, async () => {
      await show($('.cards'), small ? 'start' : 'center'); for (const c of $$('.card').slice(0, small ? 2 : 4)) { await point(c); tick(c); }
      const lost = links.filter(a => { const u = a.getAttribute('href') || ''; return u.startsWith('#') ? !document.getElementById(u.slice(1)) : !isUrl(u); });
      return lost.length ? `"${(lost[0].innerText || lost[0].ariaLabel || "קישור").split("\n")[0]}" לא מוביל לשום מקום` : '';
    }, 900);
    await step('כפתור', 'לוחץ על "חנות אונליין". הטופס קולט את זה?', 'קלט, והנושא כבר נבחר', async () => {
      const c = $('.c2'); await show(c); await point(c, true); F.topic.value = 'שיחת היכרות'; c.addEventListener('click', e => e.preventDefault(), { once: true }); c.click(); await wait(300); await show(form); await point(F.topic);
      return F.topic.value === c.dataset.topic ? '' : 'הטופס לא יודע על מה לחצתי';
    });
    await step('טופס ריק', 'עכשיו אני מנסה להפיל. שולח טופס ריק.', 'הטופס עצר אותי', async () => {
      ['name', 'phone', 'msg'].forEach(n => F[n].value = ''); const p = await submit(); return p.name && p.phone ? '' : 'הטופס נשלח ריק';
    });
    await step('אותיות בטלפון', 'ואם רושמים אותיות במקום טלפון?', 'גם פה נעצרתי', async () => {
      await point(F.name); await type(F.name, 'ישראל'); await point(F.phone); await type(F.phone, 'אין לי'); return (await submit()).phone ? '' : 'הטופס קיבל אותיות בתור טלפון';
    });
    await step('ספרה חסרה', 'ומספר שחסרה בו ספרה?', 'גם את זה הוא תפס', async () => {
      await point(F.phone); await type(F.phone, '050-000000'); return (await submit()).phone ? '' : 'הטופס קיבל מספר חסר';
    });
    await step('מההתחלה ועד הסוף', 'ועכשיו כמו לקוח אמיתי, עד הסוף.', 'הפנייה מוכנה לוואטסאפ שלי', async () => {
      await point(F.phone); await type(F.phone, '050-9700059'); const p = await submit(), m = message(); if (Object.keys(p).length) return 'טופס תקין נחסם';
      sent.textContent = m; sent.classList.add('on'); return ['ישראל', '050-9700059', F.topic.value].every(x => m.includes(x)) ? '' : 'חסרים פרטים בהודעה';
    }, 2600);
    finish(results);
  } catch (e) { if (id === run) clean(); if (e !== 'stop') throw e; }
}
/* הדוח. תקלה נכתבת כמו באג: מה עשיתי ומה קרה */
function finish(results) {
  clean(); const bad = results.filter(r => r.got), li = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text, className: cls || '' });
  $('h3', report).textContent = bad.length ? (bad.length === 1 ? 'מצאתי תקלה אחת' : `מצאתי ${bad.length} תקלות`) : `${results.length} בדיקות, אפס תקלות`;
  $('ul', report).replaceChildren(...results.map(r => { const x = li('li', '', r.got ? 'bad' : 'ok'); x.append(li('b', r.title)); if (r.got) x.append(li('span', `עשיתי: ${r.ask}`), li('span', `קרה: ${r.got}`)); else x.append(li('span', r.want)); return x; }));
  report.hidden = false; pose($('.me', report), bad.length ? 'bug' : 'excited'); report.focus({ preventScroll: true });
}
const close = el => { report.hidden = true; el.focus({ preventScroll: true }); };
$('.x', report).onclick = () => close(sw); $('.btn', report).onclick = e => { e.preventDefault(); report.hidden = true; go($('#contact')); };
report.onkeydown = e => { if (e.key === 'Escape') close(sw); };
sw.onchange = () => sw.checked ? start() : clean();
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, e => { if (live && (e.key === 'Escape' || !e.target.closest?.('.tour label'))) clean(); }, { passive: true }));
})();
