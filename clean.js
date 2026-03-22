const fs = require('fs');
const path = require('path');
const publicDir = path.join(__dirname, 'public');

const files = fs.readdirSync(publicDir).filter(f => f.endsWith('.html'));
const selectorsToRemove = [
    'nav', 'nav\\.nav-hidden', '\\.nav-logo', '\\.nav-logo img', '\\.nav-links', 
    '\\.nav-links a', '\\.nav-links a:hover', '\\.nav-actions', '\\.nav-cta', '\\.nav-cta:hover',
    '\\.profile-btn', '\\.profile-menu', '\\.profile-menu\\.show', '\\.profile-menu a, \\.profile-menu button',
    '\\.profile-menu a:last-child, \\.profile-menu button:last-child', '\\.profile-menu a:hover, \\.profile-menu button:hover',
    'footer', '\\.footer-grid', '\\.footer-logo', '\\.footer-logo span', '\\.footer-tagline',
    '\\.footer-heading', '\\.footer-list', '\\.footer-list li', '\\.footer-list a', '\\.footer-list a:hover', '\\.footer-bottom'
];

files.forEach(file => {
    const filePath = path.join(publicDir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    let lines = content.split('\n');
    let modified = false;
    let newLines = [];

    for (let line of lines) {
        let originalLine = line;
        
        let shouldRemove = false;
        for (let sel of selectorsToRemove) {
            let regex = new RegExp('^\\s*' + sel + '\\s*\\{');
            if (regex.test(line)) {
                shouldRemove = true;
                break;
            }
        }
        if (shouldRemove) {
            modified = true;
            continue;
        }

        if (line.includes('@media')) {
            let matches = line.match(/(@media[^{]+\{\s*)(.*)(\})/);
            if (matches) {
                let prefix = matches[1];
                let rulesStr = matches[2];
                let suffix = matches[3];
                
                let rules = rulesStr.split('}').map(r => r + '}').slice(0, -1);
                
                let keepRules = rules.filter(r => {
                    let rTrim = r.trim();
                    for (let sel of selectorsToRemove) {
                        let regex = new RegExp('^' + sel + '\\s*\\{');
                        if (regex.test(rTrim)) {
                            return false; 
                        }
                    }
                    return true;
                });
                
                let cleanedLine = prefix + keepRules.join(' ').trim() + (keepRules.length ? ' ' : '') + suffix;
                if (cleanedLine !== line) {
                    line = cleanedLine;
                    modified = true;
                }
            }
        }
        newLines.push(line);
    }

    if (modified) {
        fs.writeFileSync(filePath, newLines.join('\n'));
        console.log('Cleaned ' + file);
    }
});
