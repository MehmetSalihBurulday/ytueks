const fs = require('fs');

function cleanBlock(filePath) {
    if (!fs.existsSync(filePath)) return;
    let text = fs.readFileSync(filePath, 'utf8');
    
    let modified = false;
    
    // Remove nav block
    const navRegex = /\/\*\s*── NAV ──[^\n]*\n([\s\S]*?)\/\*\s*── (HERO|SECTION) ──/i;
    if (navRegex.test(text)) {
        text = text.replace(navRegex, '/* ── $1 ──');
        modified = true;
    }
    
    // Remove footer block
    const footerRegex = /\/\*\s*── FOOTER ──[^\n]*\n([\s\S]*?)\/\*\s*── RESPONSIVE ──/i;
    if (footerRegex.test(text)) {
        text = text.replace(footerRegex, '/* ── RESPONSIVE ──');
        modified = true;
    }

    if (modified) {
        fs.writeFileSync(filePath, text);
        console.log("Fixed", filePath);
    }
}

cleanBlock('public/kurek.html');
cleanBlock('public/etkinlikler.html');
cleanBlock('public/tarihce.html');
