/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtSize = b => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const fmtDur = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') : '-';
const fmtDate = t => new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
const LOW = 70, MAX_MB = 100, MAX_SEC = 300, KEY = 'deepcheck_history';
const FACE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><circle cx="50" cy="38" r="24" fill="#38D6C4"/><path d="M8 120c4-34 22-46 42-46s38 12 42 46z" fill="#38D6C4"/></svg>');
$('#empty-img').src = FACE;
try { const u = JSON.parse(localStorage.getItem('deepcheck_user')); if (u) { $('#u-name').textContent = u.name || 'Your name'; $('#u-mail').textContent = u.email || ''; $('#u-av').textContent = (u.name || 'U')[0].toUpperCase(); } } catch (e) { }

let items = [];
try { items = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { } };

function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<svg class="i"><use href="#i-check"/></svg>' + esc(msg);
    $('#toasts').append(t);
    setTimeout(() => t.remove(), 3300);
}

/* ---------- routing (#analyze / #history) ---------- */
const TITLES = {
    analyze: ['Analyze a video', 'Upload a video and check if it is real or AI-generated.'],
    history: ['History', 'All your previous scans in one place.']
};
function route() {
    const v = location.hash === '#history' ? 'history' : 'analyze';
    $('#view-analyze').hidden = v !== 'analyze';
    $('#view-history').hidden = v !== 'history';
    $$('[data-nav]').forEach(a => a.dataset.nav === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('#title').textContent = TITLES[v][0];
    $('#sub').textContent = TITLES[v][1];
    document.title = TITLES[v][0] + ' · DeepCheck';
    closeDrawer();
    window.scrollTo(0, 0);
}
addEventListener('hashchange', route);

/* ---------- drawer + sticky bar ---------- */
const side = $('#side'), scrim = $('#scrim'), burger = $('#burger');
const desk = () => matchMedia('(min-width:901px)').matches;
const sync = () => {
    const closed = desk() && document.body.classList.contains('side-closed');
    const o = String(desk() ? !closed : side.classList.contains('open'));
    burger.setAttribute('aria-expanded', o); $('#side-close').setAttribute('aria-expanded', o);
    $$('.side .nav-item, .side .side-link').forEach(a => closed ? a.title = a.textContent.trim() : a.removeAttribute('title'));
    const U = $('.side a.user'); closed ? U.title = $('#u-name').textContent : U.removeAttribute('title');
    const L = $('.side .logo');
    if (closed) { L.title = 'Open sidebar'; L.setAttribute('aria-label', 'Open sidebar'); }
    else { L.removeAttribute('title'); L.removeAttribute('aria-label'); }
};
function openDrawer() { side.classList.add('open'); scrim.classList.add('show'); sync(); }
function closeDrawer() { side.classList.remove('open'); scrim.classList.remove('show'); sync(); }
const toggleSide = () => {
    if (desk()) {
        const c = document.body.classList.toggle('side-closed');
        try { localStorage.setItem('deepcheck_side', c ? 'closed' : 'open'); } catch (e) { }
        sync();
    } else side.classList.contains('open') ? closeDrawer() : openDrawer();
};
burger.onclick = $('#side-close').onclick = toggleSide;
$('.side .logo').addEventListener('click', e => { if (desk() && document.body.classList.contains('side-closed')) { e.preventDefault(); toggleSide(); } });
try { if (localStorage.getItem('deepcheck_side') === 'closed') document.body.classList.add('side-closed'); } catch (e) { }
sync();
addEventListener('resize', sync);
scrim.onclick = closeDrawer;
addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
addEventListener('scroll', () => $('#top').classList.toggle('scrolled', scrollY > 4), { passive: true });

/* ---------- result markup (used in the page and in the dialog) ---------- */
function resHTML(it) {
    const fake = it.v === 'fake', off = (326.73 * (1 - it.c / 100)).toFixed(2);
    return `
  <div class="res res-${it.v}">
    <div class="gauge">
      <svg viewBox="0 0 120 120" aria-hidden="true"><circle class="g-track" cx="60" cy="60" r="52"/><circle class="g-val" cx="60" cy="60" r="52" style="--off:${off}"/></svg>
      <div class="g-num"><b>${it.c}%</b><small>confidence</small></div>
    </div>
    <div class="res-body">
      <span class="badge ${it.v}">${fake ? 'Likely fake' : 'Likely real'}</span>
      <h3 tabindex="-1">${fake ? 'Signs of manipulation found' : 'No signs of manipulation found'}</h3>
      <p class="res-p">${fake ? 'The model found patterns that are common in AI-generated or edited faces.' : 'The model did not find patterns that are common in AI-generated or edited faces.'}</p>
      ${it.c < LOW ? '<p class="note-low"><svg class="i"><use href="#i-warn"/></svg><span>Low confidence. Treat this as a hint, not a verdict, and have a person review the video.</span></p>' : ''}
    </div>
  </div>
  <div class="res-meta">
    <dl class="meta">
      <div><dt>File</dt><dd>${esc(it.name)}</dd></div>
      <div><dt>Size</dt><dd>${fmtSize(it.size)}</dd></div>
      <div><dt>Length</dt><dd>${fmtDur(it.dur)}</dd></div>
      ${it.w ? `<div><dt>Resolution</dt><dd>${it.w}×${it.h}</dd></div>` : ''}
      <div><dt>Scanned</dt><dd>${fmtDate(it.t)}</dd></div>
    </dl>
    ${(it.s || []).length ? `<div class="chips">${it.s.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
  </div>`;
}

/* ---------- analyzer ---------- */
const an = $('#an'), pv = $('#pv'), drop = $('#drop'), input = $('#file');
let file = null, url = null, dur = NaN, timer = null, thumbData = '';
function snap() {
    try {
        const c = document.createElement('canvas'); c.width = 116; c.height = 84;
        const r = Math.max(116 / pv.videoWidth, 84 / pv.videoHeight), w = pv.videoWidth * r, hh = pv.videoHeight * r;
        c.getContext('2d').drawImage(pv, (116 - w) / 2, (84 - hh) / 2, w, hh);
        return c.toDataURL('image/jpeg', .6);
    } catch (e) { return ''; }
}

function setState(s) { an.dataset.state = s; }
function showErr(m) { $('#err-t').textContent = m; $('#err').hidden = false; }
function reset() {
    clearInterval(timer);
    if (url) URL.revokeObjectURL(url);
    file = url = null; dur = NaN; input.value = ''; pv.removeAttribute('src'); pv.load();
    $('#err').hidden = true;
    setState('idle');
}
function pick(f) {
    $('#err').hidden = true;
    if (!f) return;
    if (!f.type.startsWith('video/')) return showErr('This is not a video file. Please choose an MP4, MOV or WebM.');
    if (f.size > MAX_MB * 1048576) return showErr('This file is larger than ' + MAX_MB + ' MB.');
    file = f; dur = NaN;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(f);
    thumbData = '';
    pv.src = url;
    pv.onseeked = () => { thumbData = snap(); pv.onseeked = null; };
    pv.onloadedmetadata = () => {
        dur = pv.duration;
        $('#m-res').textContent = pv.videoWidth + '×' + pv.videoHeight;
        pv.currentTime = Math.min(1, dur / 2);
        $('#m-dur').textContent = fmtDur(dur);
        if (dur > MAX_SEC) { reset(); showErr('This video is longer than 5 minutes.'); }
    };
    pv.onerror = () => { reset(); showErr('This video could not be read. Try another file.'); };
    $('#m-name').textContent = f.name;
    $('#m-name').title = f.name;
    $('#m-size').textContent = fmtSize(f.size);
    $('#m-dur').textContent = '-';
    $('#m-fmt').textContent = (f.name.split('.').pop() || f.type).toUpperCase();
    setState('ready');
}
input.onchange = () => pick(input.files[0]);
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('is-over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('is-over'); }));
drop.addEventListener('drop', e => pick(e.dataTransfer.files[0]));
drop.onclick = () => input.click();
drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
$('#swap').onclick = reset;
$('#again').onclick = reset;
$('#cancel').onclick = () => { if (xhr) xhr.abort(); reset(); toast('Analysis cancelled'); };

/* ---- Backend ----
   Set API_URL to your endpoint, e.g. '/api/analyze'. It receives multipart/form-data
   (file in field "video") and must return JSON:
   { "verdict": "real" | "fake", "confidence": 0-100, "signals": ["optional", "labels"] }
   While API_URL is empty the page runs in demo mode with simulated results. */
const API_URL = '';
let xhr = null;
$('#demo-note').hidden = !!API_URL;

function runDemo(paint) {
    return new Promise(res => {
        let p = 0;
        timer = setInterval(() => {
            paint(p += 1 + Math.random() * 2);
            if (p >= 100) { clearInterval(timer); res({ verdict: Math.random() < .5 ? 'real' : 'fake', confidence: Math.round(55 + Math.random() * 44) }); }
        }, 100);
    });
}
function runApi(paint) {
    return new Promise((res, rej) => {
        const fd = new FormData(); fd.append('video', file);
        xhr = new XMLHttpRequest();
        xhr.open('POST', API_URL); xhr.responseType = 'json';
        xhr.upload.onprogress = e => e.lengthComputable && paint(e.loaded / e.total * 55);
        xhr.upload.onload = () => { let p = 55; timer = setInterval(() => paint(p = Math.min(94, p + .5)), 300); };
        xhr.onload = () => { clearInterval(timer); const r = xhr.response; xhr.status === 200 && r && r.verdict ? res(r) : rej(new Error('bad response')); };
        xhr.onerror = () => { clearInterval(timer); rej(new Error('network')); };
        xhr.onabort = () => { clearInterval(timer); rej(new Error('abort')); };
        xhr.send(fd);
    });
}

$('#go').onclick = async () => {
    if (!file) return;
    $('#r-name').textContent = file.name;
    setState('running');
    const lis = $$('#stages li'), bar = $('#bar'), pct = $('#r-pct');
    let cur = 0;
    const paint = v => {
        cur = Math.max(cur, Math.min(100, v));
        bar.style.width = cur + '%'; pct.textContent = Math.floor(cur) + '%';
        bar.parentElement.setAttribute('aria-valuenow', Math.floor(cur));
        const s = cur >= 100 ? 3 : cur < 55 ? 0 : cur < 95 ? 1 : 2;
        lis.forEach((li, i) => { li.classList.toggle('is-done', i < s); li.classList.toggle('is-active', i === s); });
    };
    paint(0);
    clearInterval(timer);
    try {
        const r = await (API_URL ? runApi(paint) : runDemo(paint));
        paint(100);
        await new Promise(ok => setTimeout(ok, 350));
        finish(r);
    } catch (e) {
        if (an.dataset.state !== 'running') return;
        setState('ready');
        toast('Analysis failed. Please try again.');
    } finally { xhr = null; }
};

function finish(r) {
    let c = +r.confidence; if (c <= 1) c *= 100;
    const it = {
        id: Date.now().toString(36), name: file.name, size: file.size, dur,
        w: pv.videoWidth, h: pv.videoHeight, th: thumbData,
        v: r.verdict === 'fake' ? 'fake' : 'real', c: Math.round(c),
        s: Array.isArray(r.signals) ? r.signals : [], t: Date.now()
    };
    items.unshift(it); save(); render();
    $('#res-box').innerHTML = resHTML(it);
    setState('done');
    $('#res-box h3').focus();
}

/* ---------- stats, recent, history ---------- */
const thumb = it => `<span class="thumb ${it.v}">${it.th ? `<img class="cap" src="${it.th}" alt="">` : `<img src="${FACE}" alt="">`}</span>`;
const badge = it => `<span class="badge ${it.v}">${it.v === 'fake' ? 'Fake' : 'Real'}</span>`;

function render() {

    $('#recent').innerHTML = items.slice(0, 4).map(it => `
    <li><button type="button" data-view="${it.id}">${thumb(it)}
      <span class="grow"><span class="nm">${esc(it.name)}</span><span class="sm">${fmtDate(it.t)}</span></span>
      <span class="cf">${it.c}%</span></button></li>`).join('');
    $('#recent-empty').hidden = items.length > 0;

    renderHistory();
}

let filter = 'all';
function renderHistory() {
    const q = $('#q').value.trim().toLowerCase(), sort = $('#sort').value;
    const list = items
        .filter(i => (filter === 'all' || i.v === filter) && i.name.toLowerCase().includes(q))
        .sort((a, b) => sort === 'old' ? a.t - b.t : sort === 'high' ? b.c - a.c : sort === 'low' ? a.c - b.c : b.t - a.t);

    $('#count').textContent = list.length === 1 ? '1 scan' : list.length + ' scans';
    $('#hhead').hidden = $('#hlist').hidden = !list.length;
    $('#empty').hidden = list.length > 0;

    $('#hlist').innerHTML = list.map(it => `
    <li class="hrow">
      <button class="hmain" type="button" data-view="${it.id}">${thumb(it)}
        <span class="grow"><span class="nm">${esc(it.name)}</span><span class="sm">${fmtDate(it.t)} · ${fmtSize(it.size)}</span></span></button>
      <span class="hdur">${fmtDur(it.dur)}</span>
      <span class="hbadge">${badge(it)}</span>
      <div class="hconf"><span class="meter ${it.v}" style="--v:${it.c}"><i></i></span><b>${it.c}%</b>${it.c < LOW ? '<span class="low-tag">Low</span>' : ''}</div>
      <div class="hact">
        <button class="icon-btn" type="button" data-view="${it.id}" aria-label="View details for ${esc(it.name)}"><svg class="i"><use href="#i-eye"/></svg></button>
        <button class="icon-btn danger" type="button" data-del="${it.id}" aria-label="Delete ${esc(it.name)}"><svg class="i"><use href="#i-trash"/></svg></button>
      </div>
    </li>`).join('');
}

$('#q').oninput = renderHistory;
$('#sort').onchange = renderHistory;
$$('#seg button').forEach(b => b.onclick = () => {
    filter = b.dataset.f;
    $$('#seg button').forEach(x => x.setAttribute('aria-pressed', x === b));
    renderHistory();
});

/* ---------- dialogs ---------- */
const dDetail = $('#dlg-detail'), dDel = $('#dlg-del');
let current = null;

function openDetail(id) {
    const it = items.find(i => i.id === id);
    if (!it) return;
    current = id;
    $('#d-name').textContent = it.name;
    $('#d-date').textContent = fmtDate(it.t);
    $('#d-body').innerHTML = resHTML(it);
    dDetail.showModal();
}
function askDelete(id) { current = id; dDel.showModal(); }

document.addEventListener('click', e => {
    const v = e.target.closest('[data-view]'), d = e.target.closest('[data-del]');
    if (v) openDetail(v.dataset.view);
    if (d) askDelete(d.dataset.del);
    if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
    if (e.target === dDetail || e.target === dDel) e.target.close(); // click on backdrop
});
$('#d-del').onclick = () => { dDetail.close(); askDelete(current); };
$('#del-ok').onclick = () => {
    items = items.filter(i => i.id !== current);
    save(); render(); dDel.close(); toast('Scan deleted');
};

/* ---------- init ---------- */
setState('idle');
render();
route();