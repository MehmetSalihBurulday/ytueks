(function () {
  /* ── 1. MODERN FOOTER CSS (Dark Mode Uyumlu) ── */
  var footerStyles = `
    .xtrm-footer {
      background: #FAFCFE;
      border-top: 1px solid rgba(42, 125, 176, 0.15);
      padding: 80px 5vw 40px;
      font-family: 'DM Sans', sans-serif;
      color: #64748b;
      transition: background 0.4s ease, border-color 0.4s ease;
      position: relative;
      z-index: 10;
    }

    /* Dark Mode Uyumu (Sisteminle %100 entegre) */
    html[data-theme="dark"] .xtrm-footer {
      background: #050b14;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      color: #94a3b8;
    }

    .xtrm-footer-grid {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr 1fr;
      gap: 60px;
      max-width: 1400px;
      margin: 0 auto;
      margin-bottom: 60px;
    }

    /* Marka Alanı */
    .xtrm-footer-brand {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 20px;
    }
    .xtrm-footer-logo {
      height: 40px;
      transition: transform 0.3s;
    }
    .xtrm-footer-logo:hover {
      transform: scale(1.05);
    }
    .xtrm-footer-tagline {
      font-size: 15px;
      line-height: 1.7;
      max-width: 320px;
      margin: 0;
    }

    /* Sosyal İkonlar */
    .xtrm-socials {
      display: flex;
      gap: 16px;
      margin-top: 10px;
    }
    .xtrm-social-link {
      width: 40px; height: 40px;
      border-radius: 50%;
      background: rgba(42, 125, 176, 0.05);
      display: flex; align-items: center; justify-content: center;
      color: var(--primary, #2A7DB0);
      text-decoration: none;
      font-size: 18px;
      transition: all 0.3s;
    }
    html[data-theme="dark"] .xtrm-social-link { background: rgba(255,255,255,0.05); color: #4e9eff; }
    .xtrm-social-link:hover {
      background: var(--primary, #2A7DB0);
      color: #fff;
      transform: translateY(-3px);
    }
    html[data-theme="dark"] .xtrm-social-link:hover { background: #4e9eff; }

    /* Menü Başlıkları */
    .xtrm-footer-heading {
      font-family: 'Playfair Display', serif;
      font-size: 20px;
      font-weight: 700;
      color: #0D2233;
      margin-bottom: 24px;
    }
    html[data-theme="dark"] .xtrm-footer-heading { color: #f8fafc; }

    /* Menü Linkleri */
    .xtrm-footer-list {
      list-style: none;
      padding: 0; margin: 0;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .xtrm-footer-list a {
      text-decoration: none;
      color: inherit;
      font-size: 14px;
      font-weight: 500;
      transition: all 0.3s;
      display: inline-block;
    }
    .xtrm-footer-list a:hover {
      color: var(--primary, #2A7DB0);
      transform: translateX(6px); /* Hover anında sağa kayma efekti */
    }
    html[data-theme="dark"] .xtrm-footer-list a:hover { color: #4e9eff; }

    /* İletişim Listesi */
    .xtrm-contact-list li {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 14px;
      margin-bottom: 16px;
    }

    /* Alt Kısım (Copyright) */
    .xtrm-footer-bottom {
      max-width: 1400px;
      margin: 0 auto;
      padding-top: 32px;
      border-top: 1px solid rgba(42, 125, 176, 0.15);
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      font-weight: 500;
    }
    html[data-theme="dark"] .xtrm-footer-bottom { border-top-color: rgba(255, 255, 255, 0.05); }

    /* Responsive */
    @media (max-width: 1024px) {
      .xtrm-footer-grid { grid-template-columns: 1fr 1fr; gap: 48px; }
    }
    @media (max-width: 768px) {
      .xtrm-footer { padding: 60px 24px 30px; }
      .xtrm-footer-grid { grid-template-columns: 1fr; gap: 40px; }
      .xtrm-footer-bottom { flex-direction: column; gap: 16px; text-align: center; }
    }
  `;

  var styleEl = document.createElement('style');
  styleEl.innerHTML = footerStyles;
  document.head.appendChild(styleEl);

  /* ── 2. SAYFA VE LİNK MANTIĞI (Orijinal Mantığın Korundu) ── */
  var path = window.location.pathname;
  var isHome = (path === '/' || path === '/index.html');

  var communities = [
    { href: '/bisiklet.html', label: 'Bisiklet' },
    { href: '/buz-sporlari.html', label: 'Buz Sporları' },
    { href: '/flow-arts.html', label: 'Flow Arts' },
    { href: '/kayak.html', label: 'Kış Sporları' },
    { href: '/kurek.html', label: 'Kürek' },
    { href: '/parkour.html', label: 'Parkour' },
    { href: '/wing-chun.html', label: 'Wing Chun' },
    { href: '/yildiz-teker.html', label: 'Yıldız Teker' }
  ];

  var commHtml = communities.map(function (c) {
    var href = isHome ? '#topluluklar' : c.href;
    return '<li><a href="' + href + '">' + c.label + '</a></li>';
  }).join('');

  var pagesHtml =
    '<li><a href="/">Anasayfa</a></li>\n' +
    '<li><a href="' + (isHome ? '#kayit' : '/#kayit') + '">Üye Ol</a></li>\n' +
    '<li><a href="/blog.html">Blog</a></li>\n' +
    '<li><a href="/etkinlikler.html">Etkinlikler</a></li>\n' +
    '<li><a href="/tarihce.html">Tarihçe</a></li>';

  /* ── 3. HTML YAPI OLUŞTURMA ── */
  var footerHtml = `
    <footer class="xtrm-footer">
        <div class="xtrm-footer-grid">
            <div class="xtrm-footer-brand">
                <img src="/ekstrem-sporlar.png" alt="YTÜ Sporlar" class="xtrm-footer-logo" onerror="this.src='https://via.placeholder.com/150x40?text=YTU+EKSTREM'">
                <p class="xtrm-footer-tagline">Yıldız Teknik Üniversitesi Spor Toplulukları. Hareket et, geliş, sınırlarını zorla.</p>
                <div class="xtrm-socials">
                    <a href="#" class="xtrm-social-link" title="Instagram">📸</a>
                    <a href="#" class="xtrm-social-link" title="Twitter">🐦</a>
                    <a href="#" class="xtrm-social-link" title="YouTube">▶️</a>
                </div>
            </div>
            
            <div>
                <div class="xtrm-footer-heading">Topluluklar</div>
                <ul class="xtrm-footer-list">
                    ${commHtml}
                </ul>
            </div>
            
            <div>
                <div class="xtrm-footer-heading">Keşfet</div>
                <ul class="xtrm-footer-list">
                    ${pagesHtml}
                </ul>
            </div>
            
            <div>
                <div class="xtrm-footer-heading">İletişim</div>
                <ul class="xtrm-footer-list xtrm-contact-list">
                    <li><span>✉️</span> <a href="mailto:sporlar@yildiz.edu.tr">sporlar@yildiz.edu.tr</a></li>
                    <li><span>📍</span> <a href="#">YTÜ Davutpaşa Kampüsü</a></li>
                    <li><span>📞</span> <a href="#">0212 383 44 44</a></li>
                </ul>
            </div>
        </div>
        
        <div class="xtrm-footer-bottom">
            <span>© 2026 YTÜ Ekstrem Sporlar. Tüm hakları saklıdır.</span>
            <span>Davutpaşa / İstanbul</span>
        </div>
    </footer>
  `;

  var target = document.getElementById('footer-placeholder');
  if (target) {
    target.outerHTML = footerHtml;
  } else {
    document.body.insertAdjacentHTML('beforeend', footerHtml);
  }
})();