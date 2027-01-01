const fs = require('node:fs');
const path = require('node:path');

const illustrationsBySubcategory = {
  'sub-pc-portables': '<rect x="145" y="58" width="190" height="132" rx="12"/><rect x="158" y="71" width="164" height="104" rx="5" fill="url(#screen)"/><path d="M125 198h230l-17 18H142z"/>',
  'sub-pc-de-bureau': '<rect x="106" y="70" width="190" height="132" rx="12"/><rect x="120" y="84" width="162" height="104" rx="5" fill="url(#screen)"/><path d="M201 202v22m-44 8h88"/><rect x="316" y="94" width="62" height="132" rx="10"/><circle cx="347" cy="116" r="5" fill="#fff"/>',
  'sub-smartphones': '<rect x="176" y="38" width="128" height="220" rx="24"/><rect x="187" y="58" width="106" height="175" rx="12" fill="url(#screen)"/><rect x="220" y="45" width="40" height="4" rx="2" fill="#fff"/>',
  'sub-tablettes': '<rect x="138" y="42" width="204" height="216" rx="22"/><rect x="151" y="58" width="178" height="184" rx="10" fill="url(#screen)"/><circle cx="240" cy="250" r="3" fill="#fff"/>',
  'sub-ecouteurs': '<path d="M155 168v-28a85 85 0 0 1 170 0v28"/><rect x="143" y="148" width="38" height="74" rx="18"/><rect x="299" y="148" width="38" height="74" rx="18"/><path d="M210 89q30-18 60 0"/>',
  'sub-consoles': '<rect x="106" y="93" width="268" height="136" rx="32"/><path d="M158 145v40m-20-20h40"/><circle cx="315" cy="151" r="8" fill="#fff"/><circle cx="339" cy="176" r="8" fill="#fff"/><path d="M219 121h42v78h-42z" fill="url(#screen)"/>',
  'sub-televiseurs': '<rect x="74" y="64" width="332" height="166" rx="14"/><rect x="88" y="78" width="304" height="138" rx="6" fill="url(#screen)"/><path d="M214 232v20m52-20v20m-82 7h112"/>',
};

const palettes = [
  ['#9278ff', '#35d5ff'],
  ['#ff7b9b', '#ffbc68'],
  ['#5be0bb', '#52a7ff'],
  ['#ffc45c', '#ff718b'],
  ['#58c8ff', '#a88aff'],
  ['#88df7a', '#42d4c6']
];

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  })[character]);
}

function paletteFor(id) {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return palettes[hash % palettes.length];
}

function writeProductIllustration(root, product) {
  const shape = illustrationsBySubcategory[product.subcategoryId];
  if (!shape) throw new Error(`Aucune illustration pour la sous-catégorie ${product.subcategoryId}`);

  const [accent, secondary] = paletteFor(product.id);
  const relativePath = `assets/illustrations/${product.subcategoryId}.svg`;
  const outputPath = path.join(root, relativePath);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340" role="img" aria-labelledby="title description">
<title id="title">${escapeXml(product.subcategoryName)}</title>
<desc id="description">Illustration vectorielle NOVA pour ${escapeXml(product.subcategoryName)}; visuel indicatif, pas une photographie.</desc>
<defs>
  <linearGradient id="background" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#11172e"/><stop offset="1" stop-color="#22203d"/></linearGradient>
  <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${accent}"/><stop offset="1" stop-color="${secondary}"/></linearGradient>
  <linearGradient id="body" x1="0" y1="0" x2="0.9" y2="1"><stop stop-color="#f8f8ff"/><stop offset="1" stop-color="#aeb6d0"/></linearGradient>
</defs>
<rect width="480" height="340" rx="28" fill="url(#background)"/>
<circle cx="372" cy="84" r="94" fill="${accent}" opacity=".13"/>
<circle cx="94" cy="266" r="110" fill="${secondary}" opacity=".1"/>
<path d="M52 274h376" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>
<g fill="url(#body)" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
${shape}
</g>
<rect x="52" y="286" width="376" height="2" rx="1" fill="#fff" opacity=".14"/>
<text x="54" y="310" fill="${accent}" font-family="Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="2">NOVA</text>
<text x="54" y="330" fill="#f3f4ff" font-family="Arial,sans-serif" font-size="13">${escapeXml(product.subcategoryName)}</text>
</svg>`;

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, svg, 'utf8');
  return relativePath;
}

module.exports = { writeProductIllustration };
