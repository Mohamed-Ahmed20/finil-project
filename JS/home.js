var top_ = document.getElementById('top');
function onScroll() { top_.classList.toggle('solid', scrollY > 40); }
addEventListener('scroll', onScroll, { passive: true });
onScroll();
document.getElementById('yr').textContent = new Date().getFullYear();

// ---------- Mobile menu ----------
var burger = document.getElementById('burger');
function menu(open) {
    top_.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
}
burger.addEventListener('click', function () { menu(!top_.classList.contains('open')); });
document.querySelectorAll('.nav a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
addEventListener('click', function (e) { if (!top_.contains(e.target)) menu(false); });
matchMedia('(min-width: 901px)').addEventListener('change', function (e) { if (e.matches) menu(false); });

// ---------- Video: fade in when ready, still image for reduced motion ----------
var vid = document.querySelector('.hero video');
var calm = matchMedia('(prefers-reduced-motion: reduce)');
// أول فريم جاهز = نظهر الفيديو (كان canplay، وده مش بيحصل مع preload="none")
vid.addEventListener('loadeddata', function () { vid.classList.add('ready'); }, { once: true });
function toggleVideo() {
    if (calm.matches) { vid.pause(); vid.preload = 'auto'; vid.load(); } // يعرض أول فريم ثابت بدل البوستر
    else vid.play().catch(function () { });
}
calm.addEventListener('change', toggleVideo);
toggleVideo();

// ---------- Pause the hero (and its video) while it is off screen ----------
if ('IntersectionObserver' in window) {
    var pauser = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            en.target.classList.toggle('off', !en.isIntersecting);
            if (en.target === document.querySelector('.hero')) {
                if (!en.isIntersecting) vid.pause();
                else if (!calm.matches) vid.play().catch(function () { });
            }
        });
    });
    pauser.observe(document.querySelector('.hero'));
}

// ---------- Face landmarks ----------
// [x, y] of every dot in the face art (art size is 1930 x 2048).
// Each one gets a ring + flash that fires when the scan line reaches its height (see .node in home.css).
var NODES = [[964, 102], [631, 203], [1300, 204], [456, 439], [1472, 441], [963, 442], [771, 517], [1161, 517], [1348, 626], [580, 628], [833, 645], [1099, 646], [493, 708], [1433, 708], [639, 722], [788, 722], [1143, 722], [1291, 723], [655, 758], [1158, 759], [1275, 759], [770, 760], [571, 762], [1357, 762], [926, 793], [1003, 793], [1365, 812], [564, 812], [853, 842], [1356, 842], [574, 843], [1078, 843], [685, 866], [1243, 867], [765, 881], [1164, 882], [873, 901], [1057, 903], [1261, 909], [668, 910], [440, 922], [1488, 923], [1018, 999], [909, 1000], [1085, 1059], [843, 1059], [1354, 1085], [573, 1085], [899, 1089], [1030, 1090], [846, 1123], [1084, 1124], [992, 1146], [939, 1147], [908, 1237], [1023, 1237], [966, 1252], [1052, 1305], [880, 1306], [1178, 1308], [753, 1309], [648, 1314], [964, 1315], [1281, 1315], [1412, 1320], [517, 1324], [857, 1387], [1075, 1387], [964, 1400], [964, 1448], [770, 1544], [1160, 1546], [964, 1570], [826, 1636], [1102, 1638], [966, 1648]];
var SVG_NS = 'http://www.w3.org/2000/svg';
var ART_H = 2048;

document.querySelectorAll('.nodes').forEach(function (svg) {
    NODES.forEach(function (p) {
        var g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'node');
        g.style.setProperty('--y', (p[1] / ART_H).toFixed(4));
        [['ring', 24], ['core', 15]].forEach(function (c) {
            var el = document.createElementNS(SVG_NS, 'circle');
            el.setAttribute('class', c[0]);
            el.setAttribute('cx', p[0]);
            el.setAttribute('cy', p[1]);
            el.setAttribute('r', c[1]);
            g.appendChild(el);
        });
        svg.appendChild(g);
    });
});

// ---------- Hero card: cycles between analyzing / real / manipulated ----------
var hd = document.getElementById('heroDemo');
var vLabel = document.getElementById('vLabel');
var vPct = document.getElementById('vPct');
var seq = [['Analyzing…', '', 0], ['Real', '97%', 0], ['Analyzing…', '', 0], ['Manipulated', '94%', 1]];
var si = 0;
function tick() {
    var s = seq[si++ % seq.length];
    vLabel.textContent = s[0];
    vPct.textContent = s[1];
    hd.classList.toggle('fake', !!s[2]);
}
tick();
if (!calm.matches) setInterval(tick, 1800);
// start the scan only now that the landmarks exist
hd.classList.add('go');

// ---------- Hero card: 3D tilt that follows the mouse ----------
if (!calm.matches) {
    var hero = document.querySelector('.hero');
    var tgt = { x: 0, y: 0 }, cur = { x: 0, y: 0 }, raf = 0;
    function clamp(v) { return Math.max(-1, Math.min(1, v)); }
    function ease() {
        // move a bit closer to the target every frame = smooth, slightly lazy motion
        cur.x += (tgt.x - cur.x) * .1;
        cur.y += (tgt.y - cur.y) * .1;
        hd.style.setProperty('--mx', cur.x.toFixed(3));
        hd.style.setProperty('--my', cur.y.toFixed(3));
        var moving = Math.abs(tgt.x - cur.x) > .001 || Math.abs(tgt.y - cur.y) > .001;
        raf = moving ? requestAnimationFrame(ease) : 0;
    }
    function aim(x, y) { tgt.x = x; tgt.y = y; if (!raf) raf = requestAnimationFrame(ease); }
    hero.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = hd.getBoundingClientRect();
        if (!r.width) return;   // card hidden on small screens
        // 0 = mouse over the card center, +-1 = about 1.4 card sizes away (or more)
        aim(clamp((e.clientX - r.left - r.width / 2) / (r.width * 1.4)),
            clamp((e.clientY - r.top - r.height / 2) / (r.height * 1.4)));
        hd.style.setProperty('--hov', 1);
    });
    hero.addEventListener('pointerleave', function () {
        aim(0, 0);
        hd.style.setProperty('--hov', 0);
    });
}

// ---------- Demo scan (simulated, alternates real / manipulated) ----------
var scanner = document.getElementById('scanner');
var runBtn = document.getElementById('runDemo');
var bar = document.getElementById('bar');
var log = document.getElementById('log');
var result = document.getElementById('result');
var steps = [
    'Sampling frames evenly',
    'Detecting and cropping faces',
    'Extracting features (XceptionNet)',
    'Refining with attention (CBAM)',
    'Analyzing frames over time (GRU)',
    'Scoring: real or fake (sigmoid)'
];
var nextFake = true;

runBtn.addEventListener('click', function () {
    runBtn.disabled = true;
    scanner.classList.remove('done', 'fake');
    scanner.classList.add('run');
    log.innerHTML = '';
    result.className = 'result';
    bar.style.width = '0';

    steps.forEach(function (s, i) {
        setTimeout(function () {
            var li = document.createElement('li');
            li.textContent = s;
            log.appendChild(li);
            bar.style.width = ((i + 1) / (steps.length + 1) * 100) + '%';
        }, 600 * (i + 1));
    });

    setTimeout(function () {
        bar.style.width = '100%';
        scanner.classList.remove('run');
        scanner.classList.add('done');
        scanner.classList.toggle('fake', nextFake);
        document.getElementById('rLabel').textContent = nextFake ? 'Manipulated' : 'Real';
        document.getElementById('rPct').textContent = nextFake ? '94%' : '97%';
        result.className = 'result show' + (nextFake ? ' fake' : '');
        nextFake = !nextFake;
        runBtn.disabled = false;
        runBtn.textContent = 'Run it again';
    }, 600 * (steps.length + 1));
});

// ---------- Under the hood: the active step follows the scroll ----------
var pipe = document.getElementById('pipeline');
var sigFake = false, sigRun = 0;

function sigmoid(z) { return 1 / (1 + Math.exp(-z)); }

// step 6: a dot slides along the sigmoid curve to the final score (alternates fake / real)
function runSigmoid() {
    var dot = document.getElementById('sigDot'), gv = document.getElementById('sigV'), gh = document.getElementById('sigH');
    var zt = document.getElementById('sigZ'), pt = document.getElementById('sigP');
    var pill = document.getElementById('sigPill'), pillT = document.getElementById('sigPillT');
    var svg = document.getElementById('sigSvg');
    sigFake = !sigFake;
    var target = sigFake ? 2.8 : -3.4, from = -6, dur = 2000, t0 = 0, me = ++sigRun;
    pill.classList.remove('show', 'fake');
    svg.classList.remove('fake');
    function place(z) {
        var x = 60 + (z + 6) / 12 * 380, y = 300 - sigmoid(z) * 220;
        dot.setAttribute('cx', x); dot.setAttribute('cy', y);
        gv.setAttribute('x1', x); gv.setAttribute('x2', x); gv.setAttribute('y1', y); gv.setAttribute('y2', 300);
        gh.setAttribute('x1', 60); gh.setAttribute('x2', x); gh.setAttribute('y1', y); gh.setAttribute('y2', y);
        zt.textContent = 'z = ' + z.toFixed(1);
        pt.textContent = '\u03C3(z) = ' + sigmoid(z).toFixed(2);
    }
    function done() {
        var p = sigmoid(target);
        pillT.textContent = sigFake ? 'Fake \u00B7 ' + Math.round(p * 100) + '%' : 'Real \u00B7 ' + Math.round((1 - p) * 100) + '%';
        pill.classList.toggle('fake', sigFake);
        svg.classList.toggle('fake', sigFake);
        pill.classList.add('show');
    }
    place(from);
    if (calm.matches) { place(target); done(); return; }
    function frame(ts) {
        if (me !== sigRun) return;   // another run started
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        place(from + (target - from) * e);
        if (k < 1) requestAnimationFrame(frame); else done();
    }
    requestAnimationFrame(frame);
}

if (pipe) {
    var pSteps = [].slice.call(pipe.querySelectorAll('.pstep'));
    var pViews = [].slice.call(pipe.querySelectorAll('.pv'));
    var pList = document.getElementById('pipeSteps');
    var pStage = document.getElementById('pipeStage');
    var pTag = document.getElementById('stageTag');
    var small = matchMedia('(max-width: 900px)');
    var active = -1, queued = false;

    function setStep(i) {
        if (i === active) return;
        active = i;
        pSteps.forEach(function (s, k) { s.classList.toggle('on', k === i); s.classList.toggle('done', k < i); });
        pViews.forEach(function (v, k) { v.classList.toggle('on', k === i); });
        pList.style.setProperty('--prog', (i / (pSteps.length - 1)).toFixed(3));
        pTag.innerHTML = pSteps[i].getAttribute('data-tag');
        if (i === pSteps.length - 1) runSigmoid();
    }
    function focusY() {
        if (!small.matches) return innerHeight * .5;
        var sb = pStage.getBoundingClientRect().bottom;
        return sb + (innerHeight - sb) * .4;
    }
    function pick() {
        queued = false;
        var pr = pipe.getBoundingClientRect();
        if (pr.bottom < 0 || pr.top > innerHeight) return;
        var f = focusY(), best = 0, bd = Infinity;
        pSteps.forEach(function (s, i) {
            var r = s.querySelector('.pbody').getBoundingClientRect();
            var d = Math.abs(r.top + r.height / 2 - f);
            if (d < bd) { bd = d; best = i; }
        });
        setStep(best);
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(pick); } }
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    pSteps.forEach(function (s) {
        function go() {
            var r = s.querySelector('.pbody').getBoundingClientRect();
            scrollBy({ top: r.top + r.height / 2 - focusY(), behavior: calm.matches ? 'auto' : 'smooth' });
        }
        s.addEventListener('click', go);
        s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    pick();
}

// ---------- Reveal on scroll ----------
if (!calm.matches && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            var el = en.target;
            el.classList.add('in');
            io.unobserve(el);
        });
    }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });

    document.querySelectorAll('.pipe-head, .sec h2, .sec > p, .cards .c, .faq details, .demo-txt, .scanner, .limit-note').forEach(function (el) {
        var idx = [].indexOf.call(el.parentNode.children, el);
        var staggered = el.matches('.c, details') || el.matches('.sec > p');
        el.style.setProperty('--i', staggered ? Math.min(idx, 5) : 0);
        el.classList.add('reveal');
        io.observe(el);
    });
}