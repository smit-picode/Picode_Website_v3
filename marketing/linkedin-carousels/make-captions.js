// Generates captions.md (slide-by-slide copy + LinkedIn caption) from carousels.data.js.
//   node make-captions.js
const fs = require('fs');
const path = require('path');
const all = require('./carousels.data.js');

const slideText = s => {
  switch (s.t) {
    case 'cover': case 'text': return [s.eb, `**${s.title}**`, s.sub || s.body].filter(Boolean).join(' — ');
    case 'stat': return [s.eb, `**${s.big}** ${s.text}`, s.body, s.src].filter(Boolean).join(' — ');
    case 'list': return [s.eb, `**${s.title}**`].filter(Boolean).join(' — ') + '\n' + s.items.map(([a, b]) => `    - ${a}: ${b}`).join('\n');
    case 'check': return [s.eb, `**${s.title}**`].filter(Boolean).join(' — ') + '\n' + s.items.map(x => `    - ✓ ${x}`).join('\n');
    case 'compare': return [s.eb, `**${s.title}**`].filter(Boolean).join(' — ') + `\n    - ${s.left.h}: ${s.left.items.join(' · ')}\n    - ${s.right.h}: ${s.right.items.join(' · ')}`;
    case 'quote': return `“${s.text}” — ${s.by}`;
    case 'chips': return [s.eb, `**${s.title}**`].filter(Boolean).join(' — ') + '\n' + s.groups.map(([g, l]) => `    - ${g}: ${l.join(', ')}`).join('\n');
    case 'cta': return `**${s.title}** — ${s.body} [${s.btn || 'Start a conversation'}]`;
    default: return '';
  }
};

let md = '# Picode — LinkedIn carousels\n\nEach carousel is one seamless 1080×1350 panorama in Figma (page “Carousel — AI in Software”). Export its slices as a single PDF and upload to LinkedIn as a document post.\n\n';
for (const d of all) {
  md += `## ${d.code} · ${d.name} (${d.slides.length} slides)${d.built ? '' : ' — not yet in Figma'}\n\n### Slides\n\n`;
  d.slides.forEach((s, i) => { md += `${i + 1}. ${slideText(s)}\n`; });
  md += `\n### LinkedIn caption\n\n${d.caption}\n\n${d.tags}\n\n_${d.first}_\n\n---\n\n`;
}
fs.writeFileSync(path.join(__dirname, 'captions.md'), md);
console.log(`captions.md written — ${all.length} carousels, ${all.reduce((n, d) => n + d.slides.length, 0)} slides`);
