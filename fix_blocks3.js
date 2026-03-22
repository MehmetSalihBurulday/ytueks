const fs = require('fs');

function cleanFile(filePath) {
    if (!fs.existsSync(filePath)) return;
    let t = fs.readFileSync(filePath, 'utf8');
    let mod = false;
    
    // Some files might be missing full lines, let's just forcefully remove everything
    // between /* ── NAV ── */ and the next section.
    
    // But since the names might vary:
    let n = t.replace(/\/\*\s*── NAV[\s\S]*?\/\*\s*── (HERO|SECTION)/i, '/* ── $1');
    if (n !== t) { t = n; mod = true; }
    
    let f = t.replace(/\/\*\s*── FOOTER[\s\S]*?\/\*\s*── RESPONSIVE/i, '/* ── RESPONSIVE');
    if (f !== t) { t = f; mod = true; }
    
    // For tarihce.html
    let th = t.replace(/\/\*\s*── Nav ──[\s\S]*?\/\*\s*── Dark Mode Overrides ──\s*\*\//i, '/* ── Dark Mode Overrides ── */');
    if (th !== t) { t = th; mod = true; }

    if (mod) {
        fs.writeFileSync(filePath, t);
        console.log('Fixed ' + filePath);
    } else {
        console.log('No changes needed for ' + filePath);
    }
}

['public/kurek.html', 'public/etkinlikler.html', 'public/tarihce.html'].forEach(cleanFile);
