var page = document.querySelector('.page');
var $ = function (id) { return document.getElementById(id); };

// remove all error messages + red borders inside root
function clearErrors(root) {
    root.querySelectorAll('.error').forEach(function (p) { p.textContent = ''; });
    root.querySelectorAll('input').forEach(function (i) { i.classList.remove('invalid'); });
}

// ---------- Switch between Login / Sign up ----------
function apply() {
    var login = location.hash === '#login';
    page.classList.toggle('is-login', login);
    $('loginPanel').inert = !login;
    $('signupPanel').inert = login;
    document.title = (login ? 'Log in' : 'Sign up') + ' · Deepfake Detection';
    clearErrors(document);
}
document.querySelectorAll('[data-go]').forEach(function (a) {
    a.addEventListener('click', function (e) {
        e.preventDefault();
        location.hash = a.dataset.go;
    });
});

// placeholder links (href="#") must not touch the hash, or the carousel would flip
document.querySelectorAll('a[href="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
        e.preventDefault();
        // TODO: link Forgot password / Terms / Privacy pages
    });
});

window.addEventListener('hashchange', apply);
apply();
requestAnimationFrame(function () {
    requestAnimationFrame(function () { page.classList.remove('preload'); });
});

// ---------- Show / hide password ----------
document.querySelectorAll('.toggle').forEach(function (btn) {
    var isConfirm = btn.dataset.target === 'su-confirm';
    btn.addEventListener('click', function () {
        var input = $(btn.dataset.target);
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
        btn.setAttribute('aria-label',
            (show ? 'Hide ' : 'Show ') + (isConfirm ? 'confirmation password' : 'password'));
    });
});

// ---------- Validation ----------
function setup(formId, check, onOk) {
    var form = $(formId);
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var ok = true;
        function fail(id, msg) {
            form.querySelector('[data-for="' + id + '"]').textContent = msg;
            var el = $(id);
            el.classList.remove('invalid'); void el.offsetWidth;
            el.classList.add('invalid');
            ok = false;
        }
        clearErrors(form);
        check(fail);
        if (ok) onOk();
    });
}

setup('signupForm', function (fail) {
    if (!$('su-name').value.trim()) fail('su-name', 'Please enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test($('su-email').value.trim())) fail('su-email', 'Please enter a valid email.');
    if ($('su-password').value.length < 8) fail('su-password', 'Use at least 8 characters.');
    if ($('su-confirm').value !== $('su-password').value) fail('su-confirm', 'Passwords do not match.');
    if (!$('su-terms').checked) fail('su-terms', 'Please accept the terms to continue.');
}, function () {
    // TODO: send name, email, password to the backend
    console.log('Signup is valid');
});

setup('loginForm', function (fail) {
    if (!/^\S+@\S+\.\S+$/.test($('li-email').value.trim())) fail('li-email', 'Please enter a valid email.');
    if (!$('li-password').value) fail('li-password', 'Please enter your password.');
}, function () {
    // TODO: send email, password to the backend
    console.log('Login is valid');
});

// ---------- Google ----------
document.querySelectorAll('.btn-social').forEach(function (btn) {
    btn.addEventListener('click', function () {
        // TODO: Google sign-in
        console.log('Google sign-in');
    });
});

// ---------- Video: play only on desktop, fade in when ready ----------
var vid = document.querySelector('.brand video');
var small = matchMedia('(max-width: 900px)');
var calm = matchMedia('(prefers-reduced-motion: reduce)');

vid.addEventListener('loadeddata', function () { vid.classList.add('ready'); }, { once: true });

function toggleVideo() {
    if (small.matches) {
        vid.pause();              // the video panel is hidden on small screens, do not download it
    } else if (calm.matches) {
        vid.pause();
        vid.preload = 'auto';
        vid.load();               // shows the first frame, no poster needed
    } else {
        vid.play().catch(function () { });
    }
}
small.addEventListener('change', toggleVideo);
calm.addEventListener('change', toggleVideo);
toggleVideo();