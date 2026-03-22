(function () {
  /* ── CSS overrides ── */
  var DARK_CSS = `
    html[data-theme="dark"] body { background-color: #0f1117 !important; color: #e2e8f4 !important; }
    html[data-theme="dark"] { --white:#0f1117; --cream:#161b27; --ink:#e2e8f4; --ink-mid:#a8b8cc; --muted:#6b7d96; --border:rgba(100,140,180,0.2); --sky:#1a3350; --sky-mid:#1e3d60; --sky-deep:#2a5280; --blue:#4da3d4; --blue-dark:#3a87b5; }
    html[data-theme="dark"] nav { background:rgba(15,17,23,0.97) !important; border-color:rgba(100,140,180,0.2) !important; box-shadow:0 12px 48px rgba(0,0,0,0.4) !important; }
    html[data-theme="dark"] .nav-links a { color:#a8b8cc !important; }
    html[data-theme="dark"] .nav-links a:hover, html[data-theme="dark"] .nav-links a.active { color:#4da3d4 !important; }
    html[data-theme="dark"] .nav-hamburger span { background:#e2e8f4 !important; }
    html[data-theme="dark"] .nav-drawer { background:rgba(15,17,23,0.98) !important; }
    html[data-theme="dark"] .nav-drawer ul a { color:#e2e8f4 !important; }
    html[data-theme="dark"] .profile-menu { background:#161b27 !important; border-color:rgba(100,140,180,0.2) !important; }
    html[data-theme="dark"] .profile-menu a, html[data-theme="dark"] .profile-menu button { color:#e2e8f4 !important; border-color:rgba(100,140,180,0.1) !important; }
    html[data-theme="dark"] .profile-menu a:hover, html[data-theme="dark"] .profile-menu button:hover { background:#1e2433 !important; }
    html[data-theme="dark"] footer { background:#080c12 !important; }
    html[data-theme="dark"] section, html[data-theme="dark"] .section-wrap { background:var(--white) !important; }
    html[data-theme="dark"] .comm-card { background:#161b27 !important; }
    html[data-theme="dark"] .comm-card:hover { background:#1e2433 !important; }
    html[data-theme="dark"] .form-card, html[data-theme="dark"] .card, html[data-theme="dark"] .event-card, html[data-theme="dark"] .blog-card, html[data-theme="dark"] .equip-card { background:#161b27 !important; border-color:rgba(100,140,180,0.15) !important; }
    html[data-theme="dark"] input, html[data-theme="dark"] textarea, html[data-theme="dark"] select { background:#1e2433 !important; color:#e2e8f4 !important; border-color:rgba(100,140,180,0.3) !important; }
    html[data-theme="dark"] .ticker { background:#080c12 !important; }
    html[data-theme="dark"] .stat { border-color:rgba(100,140,180,0.15) !important; }
    html[data-theme="dark"] .hero { background:#0f1117 !important; }
    html[data-theme="dark"] .stats { background:#0f1117 !important; }
    html[data-theme="dark"] .yk-section { background:#161b27 !important; }
    html[data-theme="dark"] .register-section { background:#161b27 !important; }
    html[data-theme="dark"] .alert.success { background:#1a3320 !important; color:#7ecfa0 !important; border-color:#2a6640 !important; }
    html[data-theme="dark"] .alert.error { background:#331520 !important; color:#cf7e8a !important; border-color:#66253a !important; }
    html[data-theme="dark"] .dark-mode-btn { color:#e2e8f4 !important; }
  `;

  /* ── Inject styles into head ── */
  if (!document.getElementById('darkmode-styles')) {
    var styleEl = document.createElement('style');
    styleEl.id = 'darkmode-styles';
    styleEl.textContent = DARK_CSS;
    document.head.appendChild(styleEl);
  }

  /* ── Apply saved theme immediately (no flash) ── */
  var saved = localStorage.getItem('theme');
  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (saved === 'dark' || (!saved && prefersDark)) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }

  /* ── Add toggle button to nav ── */
  function addToggleButton() {
    if (document.getElementById('darkModeBtn')) return;
    var navActions = document.querySelector('.nav-actions');
    if (!navActions) return;

    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var btn = document.createElement('button');
    btn.id = 'darkModeBtn';
    btn.className = 'dark-mode-btn';
    btn.setAttribute('aria-label', 'Koyu/Açık mod');
    btn.innerHTML = isDark ? '☀️' : '🌙';
    btn.style.cssText = 'background:none;border:none;cursor:pointer;font-size:18px;padding:4px 8px;line-height:1;border-radius:8px;transition:opacity 0.2s;';
    btn.addEventListener('click', function () {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (dark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
        btn.innerHTML = '🌙';
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        btn.innerHTML = '☀️';
      }
    });

    var hamburger = document.getElementById('hamburgerBtn');
    if (hamburger) {
      navActions.insertBefore(btn, hamburger);
    } else {
      navActions.appendChild(btn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addToggleButton);
  } else {
    addToggleButton();
  }
  setTimeout(addToggleButton, 200);
})();
