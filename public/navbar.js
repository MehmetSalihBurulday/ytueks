(function () {
  /* ── 1. CSS (Yüzen Kapsül ve Güneş/Ay Animasyonu) ── */
  const navStyles = `
    .xtrm-nav-wrapper {
      position: fixed; top: 24px; left: 50%; transform: translateX(-50%);
      width: 90%; max-width: 1000px; z-index: 9999;
      transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .xtrm-nav-wrapper.scrolled { top: 12px; max-width: 900px; }

    .xtrm-nav {
      display: flex; align-items: center; justify-content: space-between;
      background: rgba(255, 255, 255, 0.75); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.5); border-radius: 100px;
      padding: 10px 24px; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.05);
      transition: all 0.3s ease;
    }
    
    /* SENİN DARKMODE.JS DOSYANLA TAM UYUM (html[data-theme="dark"]) */
    html[data-theme="dark"] .xtrm-nav {
      background: rgba(13, 34, 51, 0.6); border-color: rgba(255, 255, 255, 0.1);
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
    }

    .xtrm-logo { display: flex; align-items: center; }
    .xtrm-logo img { height: 32px; transition: transform 0.3s; }
    .xtrm-logo:hover img { transform: scale(1.05) rotate(-2deg); }

    .xtrm-links { display: flex; gap: 28px; list-style: none; margin: 0; padding: 0; }
    .xtrm-links a {
      text-decoration: none; font-family: 'DM Sans', sans-serif; font-size: 14px;
      font-weight: 600; color: #333; position: relative; padding: 8px 4px; transition: color 0.3s;
    }
    html[data-theme="dark"] .xtrm-links a { color: #fff; }
    .xtrm-links a:hover { opacity: 0.7; }
    .xtrm-links a::after {
      content: ''; position: absolute; bottom: -2px; left: 50%; transform: translateX(-50%) scale(0);
      width: 4px; height: 4px; border-radius: 50%; background: var(--blue, #2A7DB0);
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    html[data-theme="dark"] .xtrm-links a::after { background: #6FB5D8; }
    .xtrm-links a:hover::after, .xtrm-links a.active::after { transform: translateX(-50%) scale(1); }

    .xtrm-has-dropdown { position: relative; }
    .xtrm-nav-dropdown {
      position: absolute; top: 100%; left: 50%; transform: translateX(-50%) translateY(10px);
      background: #fff; border-radius: 12px; padding: 8px 0; min-width: 160px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.1); border: 1px solid rgba(0,0,0,0.05);
      opacity: 0; visibility: hidden; transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      list-style: none; margin-top: 15px; z-index: 10000;
    }
    html[data-theme="dark"] .xtrm-nav-dropdown { background: rgba(13, 34, 51, 0.95); border-color: rgba(255, 255, 255, 0.1); backdrop-filter: blur(20px); }
    .xtrm-has-dropdown:hover .xtrm-nav-dropdown { opacity: 1; visibility: visible; transform: translateX(-50%) translateY(0); }
    .xtrm-nav-dropdown li { margin: 0; padding: 0; }
    .xtrm-nav-dropdown a {
      display: block; padding: 10px 20px; text-decoration: none; color: #333;
      font-weight: 600; font-size: 13px; transition: all 0.3s; text-align: center;
    }
    html[data-theme="dark"] .xtrm-nav-dropdown a { color: #fff; }
    .xtrm-nav-dropdown a:hover { background: rgba(42,125,176,0.1); color: var(--blue, #2A7DB0); }
    .xtrm-nav-dropdown a::after { display: none !important; }

    .xtrm-actions { display: flex; align-items: center; gap: 12px; position: relative; }

    /* ── TEMA DEĞİŞTİRME BUTONU (Güneş/Ay) ── */
    .xtrm-theme-toggle {
      background: transparent; border: none; width: 36px; height: 36px;
      border-radius: 50%; display: flex; align-items: center; justify-content: center;
      cursor: pointer; position: relative; overflow: hidden; transition: background 0.3s; color: #333;
    }
    html[data-theme="dark"] .xtrm-theme-toggle { color: #fff; }
    .xtrm-theme-toggle:hover { background: rgba(0,0,0,0.05); }
    html[data-theme="dark"] .xtrm-theme-toggle:hover { background: rgba(255,255,255,0.1); }
    .xtrm-icon { position: absolute; font-size: 18px; transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1); pointer-events: none; }
    
    /* Animasyon Durumları */
    .xtrm-sun { opacity: 0; transform: rotate(-90deg) scale(0.5); color: #FDB813; }
    .xtrm-moon { opacity: 1; transform: rotate(0) scale(1); }
    
    html[data-theme="dark"] .xtrm-moon { opacity: 0; transform: rotate(90deg) scale(0.5); }
    html[data-theme="dark"] .xtrm-sun { opacity: 1; transform: rotate(0) scale(1); }

    .xtrm-btn {
      background: var(--blue, #2A7DB0); color: #fff !important; font-family: 'DM Sans', sans-serif;
      font-size: 13px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;
      padding: 10px 24px; border-radius: 50px; text-decoration: none; transition: all 0.3s; border: none; cursor: pointer;
    }
    .xtrm-btn:hover { background: var(--blue-dark, #1A5A82); transform: translateY(-2px); }

    .xtrm-profile {
      width: 40px; height: 40px; border-radius: 50%;
      background: linear-gradient(135deg, var(--sky-deep, #6FB5D8), var(--blue, #2A7DB0));
      color: #fff; display: none; align-items: center; justify-content: center;
      font-weight: 700; font-size: 14px; cursor: pointer; transition: transform 0.3s;
    }
    .xtrm-profile:hover { transform: scale(1.1); }

    .xtrm-dropdown {
      position: absolute; top: 50px; right: 0; background: #fff; border-radius: 16px;
      padding: 8px; min-width: 150px; box-shadow: 0 10px 30px rgba(0,0,0,0.1); border: 1px solid rgba(0,0,0,0.05);
      opacity: 0; transform: translateY(10px) scale(0.95); pointer-events: none; transition: all 0.3s;
    }
    html[data-theme="dark"] .xtrm-dropdown { background: #1a202c; border-color: #2d3748; }
    .xtrm-dropdown.show { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; }
    .xtrm-dropdown a, .xtrm-dropdown button {
      display: block; width: 100%; text-align: left; padding: 10px 16px; border-radius: 8px;
      text-decoration: none; color: #333; background: transparent; border: none; cursor: pointer; font-family: 'DM Sans', sans-serif; font-size: 14px;
    }
    html[data-theme="dark"] .xtrm-dropdown a, html[data-theme="dark"] .xtrm-dropdown button { color: #e2e8f0; }
    .xtrm-dropdown a:hover, .xtrm-dropdown button:hover { background: rgba(42,125,176,0.1); color: var(--blue, #2A7DB0); }

    .xtrm-hamburger { display: none; background: none; border: none; cursor: pointer; padding: 4px; flex-direction: column; gap: 5px; }
    .xtrm-hamburger span { display: block; width: 24px; height: 2px; background: #333; border-radius: 2px; transition: all 0.3s; }
    html[data-theme="dark"] .xtrm-hamburger span { background: #fff; }
    .xtrm-hamburger.open span:nth-child(1) { transform: translateY(7px) rotate(45deg); }
    .xtrm-hamburger.open span:nth-child(2) { opacity: 0; }
    .xtrm-hamburger.open span:nth-child(3) { transform: translateY(-7px) rotate(-45deg); }

    .xtrm-mobile-drawer {
      position: fixed; top: 0; right: -100%; width: 100%; height: 100vh;
      background: rgba(255,255,255,0.98); z-index: 9998; display: flex; flex-direction: column; justify-content: center; align-items: center;
      transition: right 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    }
    html[data-theme="dark"] .xtrm-mobile-drawer { background: rgba(10,15,25,0.98); }
    .xtrm-mobile-drawer.open { right: 0; }
    .xtrm-mobile-drawer ul { list-style: none; padding: 0; text-align: center; display: flex; flex-direction: column; gap: 32px; }
    .xtrm-mobile-drawer a:not(.xtrm-btn) { font-size: 24px; font-weight: 700; text-decoration: none; color: #333; }
    html[data-theme="dark"] .xtrm-mobile-drawer a:not(.xtrm-btn) { color: #fff; }

    @media (max-width: 900px) {
      .xtrm-nav-wrapper { width: 95%; top: 16px; }
      .xtrm-links, .xtrm-actions .xtrm-btn { display: none; }
      .xtrm-hamburger { display: flex; }
    }
  `;
  var styleEl = document.createElement('style'); styleEl.innerHTML = navStyles; document.head.appendChild(styleEl);

  /* ── 2. LİNKLER VE HTML OLUŞTURMA ── */
  var path = window.location.pathname;
  function isActive(href) {
    if (href === '/' || href === '') return path === '/' || path === '/index.html';
    return path === href || path === href.replace('.html', '');
  }

  var links = [
    { href: '/', label: 'Anasayfa' },
    { 
      href: '/#topluluklar', 
      label: 'Topluluklar ▾',
      dropdown: [
        { href: '/bisiklet.html', label: 'Bisiklet' },
        { href: '/buz-sporlari.html', label: 'Buz Sporları' },
        { href: '/kayak.html', label: 'Kış Sporları' },
        { href: '/kurek.html', label: 'Kürek' },
        { href: '#', label: 'Flow Arts' },
        { href: '/parkour.html', label: 'Parkour' },
        { href: '/wing-chun.html', label: 'Wing Chun' },
        { href: '/yildiz-teker.html', label: 'Yıldız Teker' }
      ]
    },
    { href: '/etkinlikler.html', label: 'Etkinlikler' },
    { href: '/tarihce.html', label: 'Tarihçe' },
    { href: '/blog.html', label: 'Blog' },
    { href: '/#kayit', label: 'Üye Ol' }
  ];

  var linksHtml = links.map(function (l) {
    var cls = isActive(l.href) ? ' class="active"' : '';
    var href = l.href;
    if (path === '/' || path === '/index.html') {
      if (href === '/#topluluklar') href = '#topluluklar';
      if (href === '/#kayit') href = '#kayit';
    }
    
    var html = '<li' + (l.dropdown ? ' class="xtrm-has-dropdown"' : '') + '><a href="' + href + '"' + cls + '>' + l.label + '</a>';
    
    if (l.dropdown) {
      html += '<ul class="xtrm-nav-dropdown">';
      l.dropdown.forEach(function(sub) {
        html += '<li><a href="' + sub.href + '">' + sub.label + '</a></li>';
      });
      html += '</ul>';
    }
    html += '</li>';
    
    return html;
  }).join('');

  var target = document.getElementById('navbar-placeholder');
  var wrapperEl = document.createElement('div'); wrapperEl.className = 'xtrm-nav-wrapper';
  
  wrapperEl.innerHTML = `
    <nav class="xtrm-nav">
      <a href="/" class="xtrm-logo"><img src="/ekstrem-sporlar.png" alt="YTÜ Sporlar"></a>
      <ul class="xtrm-links">${linksHtml}</ul>
      <div class="xtrm-actions">
        <button class="xtrm-theme-toggle" onclick="toggleXtrmTheme()" aria-label="Temayı Değiştir">
          <span class="xtrm-icon xtrm-sun">☀️</span>
          <span class="xtrm-icon xtrm-moon">🌙</span>
        </button>
        <a href="/member-panel.html" class="xtrm-btn" id="xtrmLoginBtn">Giriş Yap</a>
        <div class="xtrm-profile" id="xtrmProfileBtn" onclick="toggleXtrmProfile()"></div>
        <div class="xtrm-dropdown" id="xtrmProfileMenu">
          <a href="/member-panel.html">🚀 Panelim</a>
          <button onclick="logoutXtrm()">🚪 Çıkış Yap</button>
        </div>
        <button class="xtrm-hamburger" id="xtrmHamburger"><span></span><span></span><span></span></button>
      </div>
    </nav>
  `;

  var drawerEl = document.createElement('div'); drawerEl.className = 'xtrm-mobile-drawer'; drawerEl.id = 'xtrmDrawer';
  drawerEl.innerHTML = `<ul>${linksHtml}</ul><a href="/member-panel.html" class="xtrm-btn" style="margin-top: 40px;" id="xtrmDrawerBtn">Giriş Yap</a>`;

  if (target) { target.replaceWith(wrapperEl); } else { document.body.insertBefore(wrapperEl, document.body.firstChild); }
  document.body.appendChild(drawerEl);

  /* ── 3. TEMA VE ETKİLEŞİMLER (DARKMODE.JS İLE %100 UYUM) ── */
  
  // Güneş/Ay Butonuna Basıldığında Senin darkmode.js Mantığını Çalıştırır
  window.toggleXtrmTheme = function() {
    var htmlEl = document.documentElement;
    var isDark = htmlEl.getAttribute('data-theme') === 'dark';
    
    if (isDark) {
      // Karanlıktan Aydınlığa Geç
      htmlEl.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    } else {
      // Aydınlıktan Karanlığa Geç
      htmlEl.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    }
  };

  var hamBtn = document.getElementById('xtrmHamburger'); var drawer = document.getElementById('xtrmDrawer');
  if (hamBtn) {
    hamBtn.addEventListener('click', function () {
      hamBtn.classList.toggle('open'); drawer.classList.toggle('open');
      document.body.style.overflow = drawer.classList.contains('open') ? 'hidden' : '';
    });
  }

  drawer.querySelectorAll('a').forEach(function(link) {
    link.addEventListener('click', function() {
      hamBtn.classList.remove('open'); drawer.classList.remove('open'); document.body.style.overflow = '';
    });
  });

  function checkXtrmAuth() {
    var token = localStorage.getItem('token'); var user = localStorage.getItem('user');
    if (token && user) {
      try {
        var userData = JSON.parse(user);
        document.getElementById('xtrmLoginBtn').style.display = 'none';
        document.getElementById('xtrmDrawerBtn').textContent = 'Panelim';
        var profileBtn = document.getElementById('xtrmProfileBtn');
        profileBtn.style.display = 'flex';
        profileBtn.textContent = (userData.firstName.charAt(0) + userData.lastName.charAt(0)).toUpperCase();
      } catch(e) {}
    }
  }

  window.toggleXtrmProfile = function() { document.getElementById('xtrmProfileMenu').classList.toggle('show'); };
  window.logoutXtrm = function() { localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.href = '/'; };

  document.addEventListener('click', function (e) {
    var btn = document.getElementById('xtrmProfileBtn'); var menu = document.getElementById('xtrmProfileMenu');
    if (btn && menu && !btn.contains(e.target) && !menu.contains(e.target)) menu.classList.remove('show');
  });

  window.addEventListener('scroll', function () {
    if (window.scrollY > 20) { wrapperEl.classList.add('scrolled'); document.getElementById('xtrmProfileMenu').classList.remove('show'); } 
    else { wrapperEl.classList.remove('scrolled'); }
  });

  checkXtrmAuth();
})();