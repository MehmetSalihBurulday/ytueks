const nodemailer = require('nodemailer');

// Transporter oluştur - .env'deki ayarlara göre
let transporter;

function getTransporter() {
    if (transporter) return transporter;

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT) || 587;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
        console.warn('[Email] SMTP ayarlari eksik. E-posta gonderilemez.');
        return null;
    }

    transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass }
    });

    return transporter;
}

const FROM_ADDRESS = () => process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@ytu-ekstrem.com';
const SITE_NAME = 'YTU Ekstrem Sporlar';

// ─── TEMPLATE'LER ──────────────────────────────────────────

function baseLayout(title, bodyHtml) {
    return `
<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#F2F7FA;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F2F7FA;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#FAFCFE;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(42,125,176,0.08);">
        <tr>
          <td style="background:linear-gradient(135deg,#0D2233,#2C4A5E);padding:28px 32px;text-align:center;">
            <h1 style="color:#C8E8F5;margin:0;font-size:22px;">${SITE_NAME}</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;">
            <h2 style="color:#0D2233;margin:0 0 16px 0;font-size:20px;">${title}</h2>
            ${bodyHtml}
          </td>
        </tr>
        <tr>
          <td style="background:#F2F7FA;padding:20px 32px;text-align:center;font-size:12px;color:#7A9AAD;">
            &copy; ${new Date().getFullYear()} ${SITE_NAME} — Yildiz Teknik Universitesi
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// ─── EMAIL GÖNDER (temel fonksiyon) ─────────────────────────

async function sendEmail(to, subject, html, replyTo) {
    const t = getTransporter();
    if (!t) {
        console.log(`[Email][DRY] Kime: ${to} | Konu: ${subject}`);
        return { success: false, reason: 'SMTP yapilandirilmamis' };
    }

    try {
        const mailOptions = {
            from: `"${SITE_NAME}" <${FROM_ADDRESS()}>`,
            to,
            subject,
            html
        };
        if (replyTo) mailOptions.replyTo = replyTo;

        const info = await t.sendMail(mailOptions);
        console.log(`[Email] Gonderildi: ${to} (${info.messageId})`);
        return { success: true, messageId: info.messageId };
    } catch (err) {
        console.error(`[Email] Hata (${to}):`, err.message);
        return { success: false, reason: err.message };
    }
}

// ─── HAZIR EMAIL FONKSİYONLARI ─────────────────────────────

// 1. Hoş geldin / Üyelik onayı
async function sendWelcomeEmail(user) {
    const html = baseLayout('Hosgeldiniz!', `
        <p style="color:#2C4A5E;line-height:1.6;">
            Merhaba <strong>${user.firstName} ${user.lastName}</strong>,
        </p>
        <p style="color:#2C4A5E;line-height:1.6;">
            ${SITE_NAME} ailesine katildiginiz icin tesekkurler! Uyeliginiz basariyla olusturuldu.
        </p>
        <p style="color:#2C4A5E;line-height:1.6;">
            Uye paneline giris yaparak profilinizi tamamlayabilir, etkinliklere katilabilir ve
            ekipman odunc alabilirsiniz.
        </p>
        <div style="text-align:center;margin:28px 0;">
            <a href="${process.env.SITE_URL || 'http://localhost:3000'}/member-login.html"
               style="background:#2A7DB0;color:#fff;text-decoration:none;padding:14px 36px;border-radius:8px;font-weight:600;display:inline-block;">
                Panele Git
            </a>
        </div>
    `);

    return sendEmail(user.email, `${SITE_NAME} — Hosgeldiniz!`, html);
}

// 2. Etkinlik duyurusu
async function sendEventEmail(recipientEmail, event, replyTo) {
    const dateStr = event.date ? new Date(event.date).toLocaleDateString('tr-TR', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    }) : 'Belirtilmedi';

    const html = baseLayout('Yeni Etkinlik Duyurusu', `
        <p style="color:#2C4A5E;line-height:1.6;">Merhaba,</p>
        <p style="color:#2C4A5E;line-height:1.6;">
            <strong>${event.title}</strong> etkinligine davetlisiniz!
        </p>
        <table width="100%" cellpadding="8" cellspacing="0" style="margin:20px 0;border:1px solid rgba(42,125,176,0.15);border-radius:8px;">
            <tr>
                <td style="font-weight:600;color:#2A7DB0;width:120px;">Tarih</td>
                <td style="color:#0D2233;">${dateStr}</td>
            </tr>
            <tr>
                <td style="font-weight:600;color:#2A7DB0;">Konum</td>
                <td style="color:#0D2233;">${event.location || 'Belirtilmedi'}</td>
            </tr>
            <tr>
                <td style="font-weight:600;color:#2A7DB0;">Kategori</td>
                <td style="color:#0D2233;">${event.category || 'Genel'}</td>
            </tr>
        </table>
        <p style="color:#2C4A5E;line-height:1.6;">${event.description || ''}</p>
        <div style="text-align:center;margin:28px 0;">
            <a href="${process.env.SITE_URL || 'http://localhost:3000'}/etkinlikler.html"
               style="background:#2A7DB0;color:#fff;text-decoration:none;padding:14px 36px;border-radius:8px;font-weight:600;display:inline-block;">
                Etkinliklere Goz At
            </a>
        </div>
    `);

    return sendEmail(recipientEmail, `${SITE_NAME} — ${event.title}`, html, replyTo);
}

// 3. Blog onaylandi bildirimi
async function sendBlogApprovedEmail(authorEmail, blog) {
    const html = baseLayout('Blog Yaziniz Yayinda!', `
        <p style="color:#2C4A5E;line-height:1.6;">Merhaba,</p>
        <p style="color:#2C4A5E;line-height:1.6;">
            <strong>"${blog.title}"</strong> baslikli blog yaziniz editor tarafindan onaylandi ve yayina alindi.
        </p>
        <div style="text-align:center;margin:28px 0;">
            <a href="${process.env.SITE_URL || 'http://localhost:3000'}/blog"
               style="background:#2A7DB0;color:#fff;text-decoration:none;padding:14px 36px;border-radius:8px;font-weight:600;display:inline-block;">
                Yazini Gor
            </a>
        </div>
    `);

    return sendEmail(authorEmail, `${SITE_NAME} — Blog Yaziniz Yayinda`, html);
}

// 4. Genel toplu bildirim (admin gonderir)
async function sendBulkEmail(recipients, subject, messageBody, replyTo) {
    const html = baseLayout(subject, `
        <div style="color:#2C4A5E;line-height:1.7;">
            ${messageBody}
        </div>
    `);

    const results = [];
    for (const email of recipients) {
        const result = await sendEmail(email, `${SITE_NAME} — ${subject}`, html, replyTo);
        results.push({ email, ...result });
    }
    return results;
}

module.exports = {
    sendEmail,
    sendWelcomeEmail,
    sendEventEmail,
    sendBlogApprovedEmail,
    sendBulkEmail
};
