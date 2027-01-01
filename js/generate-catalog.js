const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { writeProductIllustration } = require('./product-illustrations');

const root = path.resolve(__dirname, '..');
const dataPath = path.join(root, 'data', 'products.json');

const brandData = {
  'brand-apple': ['Apple', 'États-Unis'],
  'brand-lenovo': ['Lenovo', 'Chine'],
  'brand-hp': ['HP', 'États-Unis'],
  'brand-asus': ['Asus', 'Taïwan'],
  'brand-samsung': ['Samsung', 'Corée du Sud'],
  'brand-xiaomi': ['Xiaomi', 'Chine'],
  'brand-sony': ['Sony', 'Japon'],
  'brand-microsoft': ['Microsoft', 'États-Unis'],
  'brand-nintendo': ['Nintendo', 'Japon'],
  'brand-lg': ['LG', 'Corée du Sud']
};

const subcategories = [
  {
    id: 'sub-pc-portables', kind: 'portable', basePrice: 125000,
    lines: [
      ['brand-apple', ['MacBook Air 13-inch M1 (2020)', 'MacBook Air 13-inch M2 (2022)', 'MacBook Air 15-inch M2 (2023)', 'MacBook Air 13-inch M3 (2024)', 'MacBook Air 15-inch M3 (2024)', 'MacBook Air 13-inch M4 (2025)']],
      ['brand-lenovo', ['ThinkPad X1 Carbon Gen 11', 'ThinkPad X1 Carbon Gen 12', 'ThinkPad T14 Gen 4', 'ThinkPad T14 Gen 5', 'IdeaPad Slim 5 14IMH9', 'Yoga 7 2-in-1 14IML9']],
      ['brand-hp', ['EliteBook 840 G10', 'EliteBook 840 G11', 'ProBook 440 G10', 'ProBook 440 G11', 'Pavilion Plus 14-ey', 'Envy x360 14-fc']],
    ]
  },
  {
    id: 'sub-pc-de-bureau', kind: 'desktop', basePrice: 150000,
    lines: [
      ['brand-hp', ['ProDesk 400 G9 SFF', 'ProDesk 600 G6 SFF', 'EliteDesk 800 G9 SFF', 'EliteDesk 800 G10 Tower', 'OMEN 40L GT21', 'OMEN 45L GT22']],
      ['brand-lenovo', ['ThinkCentre M70s Gen 4', 'ThinkCentre M80s Gen 4', 'ThinkCentre M90s Gen 4', 'ThinkStation P3 Tower', 'Legion Tower 5 Gen 8', 'IdeaCentre 5i Gen 8']],
      ['brand-asus', ['ExpertCenter D7 SFF D700', 'ExpertCenter D5 SFF D500', 'ExpertCenter PN64 Mini PC', 'ROG G22CH', 'ROG Strix G16CH', 'ROG NUC 970']]
    ]
  },
  {
    id: 'sub-smartphones', kind: 'phone', basePrice: 75000,
    lines: [
      ['brand-apple', ['iPhone 13', 'iPhone 14', 'iPhone 15', 'iPhone 15 Plus', 'iPhone 16', 'iPhone 16 Pro']],
      ['brand-samsung', ['Galaxy S23', 'Galaxy S23 Ultra', 'Galaxy S24', 'Galaxy S24+', 'Galaxy S24 Ultra', 'Galaxy Z Flip6']],
      ['brand-xiaomi', ['Xiaomi 13T', 'Xiaomi 13T Pro', 'Xiaomi 14', 'Xiaomi 14 Ultra', 'Redmi Note 13 Pro 5G', 'Redmi Note 14 Pro 5G']],
    ]
  },
  {
    id: 'sub-tablettes', kind: 'tablet', basePrice: 65000,
    lines: [
      ['brand-apple', ['iPad (10th generation)', 'iPad mini (6th generation)', 'iPad Air 11-inch M2', 'iPad Air 13-inch M2', 'iPad Pro 11-inch M4', 'iPad Pro 13-inch M4']],
      ['brand-samsung', ['Galaxy Tab S9', 'Galaxy Tab S9+', 'Galaxy Tab S9 Ultra', 'Galaxy Tab S9 FE', 'Galaxy Tab S10+', 'Galaxy Tab S10 Ultra']],
      ['brand-lenovo', ['Tab P12', 'Tab M11', 'Tab Plus', 'Legion Tab (Y700 2023)', 'Tab P11 Pro Gen 2', 'Yoga Tab 13']],
    ]
  },
  {
    id: 'sub-ecouteurs', kind: 'earbuds', basePrice: 12000,
    lines: [
      ['brand-apple', ['AirPods (3rd generation)', 'AirPods (4th generation)', 'AirPods 4 with Active Noise Cancellation', 'AirPods Pro (2nd generation) USB-C', 'AirPods Pro (2nd generation) Lightning', 'EarPods (USB-C)']],
      ['brand-samsung', ['Galaxy Buds2 Pro', 'Galaxy Buds FE', 'Galaxy Buds3', 'Galaxy Buds3 Pro', 'Galaxy Buds Live', 'Galaxy Buds2']],
      ['brand-sony', ['WF-1000XM5', 'WF-1000XM4', 'WF-C700N', 'WF-C510', 'LinkBuds S', 'LinkBuds Fit']],
    ]
  },
  {
    id: 'sub-consoles', kind: 'console', basePrice: 60000,
    lines: [
      ['brand-sony', ['PlayStation 5 Disc Edition', 'PlayStation 5 Digital Edition', 'PlayStation 5 Pro', 'PlayStation 4 Slim 1TB', 'PlayStation 4 Pro 1TB']],
      ['brand-microsoft', ['Xbox Series X 1TB', 'Xbox Series X 2TB Galaxy Black Special Edition', 'Xbox Series S 1TB Carbon Black', 'Xbox One X 1TB', 'Xbox One S 1TB']],
      ['brand-nintendo', ['Nintendo Switch OLED Model', 'Nintendo Switch Lite', 'Nintendo Switch (2019)', 'Nintendo Switch 2', 'Nintendo Switch Lite Hyrule Edition']],
    ]
  },
  {
    id: 'sub-televiseurs', kind: 'television', basePrice: 100000,
    lines: [
      ['brand-samsung', ['S90C 55-inch OLED 4K Smart TV', 'S95C 65-inch OLED 4K Smart TV', 'S90D 55-inch OLED 4K Smart TV', 'QN90C 65-inch Neo QLED 4K Smart TV', 'QN85D 55-inch Neo QLED 4K Smart TV', 'DU8000 55-inch Crystal UHD 4K Smart TV']],
      ['brand-lg', ['OLED C3 55-inch 4K Smart TV', 'OLED C4 65-inch 4K Smart TV', 'OLED G3 55-inch 4K Smart TV', 'OLED G4 65-inch 4K Smart TV', 'QNED85 55-inch 4K Smart TV', 'UR8000 55-inch 4K UHD Smart TV']],
      ['brand-sony', ['BRAVIA XR A80L 55-inch OLED 4K TV', 'BRAVIA XR A95L 65-inch QD-OLED 4K TV', 'BRAVIA 8 55-inch OLED 4K TV', 'BRAVIA 7 65-inch Mini LED 4K TV', 'X90L 65-inch Full Array LED 4K TV', 'X85K 55-inch LED 4K TV']],
    ]
  },
];

const categories = [
  { id: 'cat-informatique', nom: 'Informatique', parent: null },
  { id: 'cat-mobiles', nom: 'Mobiles', parent: null },
  { id: 'cat-audio', nom: 'Audio', parent: null },
  { id: 'cat-gaming', nom: 'Gaming', parent: null },
  { id: 'cat-tv-image', nom: 'TV & image', parent: null },
  { id: 'sub-smartphones', nom: 'Smartphones', parent: 'cat-mobiles' },
  { id: 'sub-tablettes', nom: 'Tablettes', parent: 'cat-mobiles' },
  { id: 'sub-pc-portables', nom: 'PC portables', parent: 'cat-informatique' },
  { id: 'sub-pc-de-bureau', nom: 'PC de bureau', parent: 'cat-informatique' },
  { id: 'sub-televiseurs', nom: 'Téléviseurs', parent: 'cat-tv-image' },
  { id: 'sub-consoles', nom: 'Consoles', parent: 'cat-gaming' },
  { id: 'sub-ecouteurs', nom: 'Écouteurs', parent: 'cat-audio' },
];
const subcategoryById = new Map(categories.filter((item) => item.parent).map((item) => [item.id, item]));
const categoryLabelById = new Map(categories.filter((item) => !item.parent).map((item) => [item.id, item.nom]));
const brands = Object.entries(brandData).map(([id, [nom, pays]]) => ({ id, nom, pays }));
const brandById = new Map(brands.map((brand) => [brand.id, brand]));
const priceFactors = [0.55, 0.68, 0.82, 0.96, 1.12, 1.34];
const products = [];

function slug(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function characteristics(kind, rank, model) {
  const memory = [8, 16, 16, 32, 32, 64][rank];
  const storage = ['256 GB', '512 GB', '512 GB', '1 TB', '1 TB', '2 TB'][rank];
  switch (kind) {
    case 'portable':
      return { RAM: `${memory} Go`, Stockage: storage, Écran: ['13,3″', '14″', '14″', '15,6″', '16″', '16″'][rank], Système: /MacBook/.test(model) ? 'macOS' : 'Windows 11' };
    case 'desktop':
      return { Processeur: ['Intel Core i3', 'Intel Core i5', 'Intel Core i5', 'Intel Core i7', 'Intel Core i7', 'Intel Core i9'][rank], RAM: `${memory} Go`, Stockage: storage, Format: ['Mini', 'SFF', 'SFF', 'Tour', 'Tour', 'Tour'][rank] };
    case 'phone':
      return { Écran: `${[6.1, 6.4, 6.5, 6.7, 6.8, 6.9][rank]}″`, RAM: `${memory} Go`, Stockage: storage, Réseau: '5G' };
    case 'tablet':
      return { Écran: `${[8.3, 10.9, 11, 11.5, 12.4, 13][rank]}″`, RAM: `${memory} Go`, Stockage: storage, Connectivité: rank % 2 ? 'Wi-Fi' : 'Wi-Fi / 5G' };
    case 'earbuds':
      return { Type: 'Écouteurs true wireless', RéductionDeBruit: rank % 2 ? 'Active' : 'Selon modèle', Autonomie: `${5 + rank} h (écouteurs)`, Connexion: 'Bluetooth' };
    case 'console':
      return { Type: 'Console / système de jeu', Stockage: storage, Résolution: rank > 2 ? 'Jusqu’à 4K' : 'Jusqu’à 1440p', Réseau: 'Wi-Fi' };
    case 'television':
      return { Écran: `${[43, 50, 55, 55, 65, 75][rank]}″`, Résolution: '4K UHD', Technologie: /OLED/.test(model) ? 'OLED' : /QLED|Mini LED/.test(model) ? 'QLED / Mini LED selon modèle' : 'LED', SmartTV: 'Oui' };
    default:
      throw new Error(`Type de sous-catégorie inconnu: ${kind}`);
  }
}

for (const subcategory of subcategories) {
  const subcategoryRecord = subcategoryById.get(subcategory.id);
  if (!subcategoryRecord) throw new Error(`Sous-catégorie introuvable: ${subcategory.id}`);
  if (subcategory.lines.length !== 3) throw new Error(`Trois marques sont requises pour ${subcategory.id}.`);
  const categoryId = subcategoryRecord.parent;
  const categoryName = categoryLabelById.get(categoryId);
  for (const [brandId, models] of subcategory.lines) {
    const brand = brandById.get(brandId);
    if (!brand || models.length < 5) throw new Error(`Liste de modèles invalide pour ${brandId} / ${subcategory.id}`);
    const generatedModels = models.slice(0, 5);
    generatedModels.forEach((model, rank) => {
      const name = `${brand.nom} ${model}`;
      const id = `${brandId}-${slug(model)}-${rank + 1}`;
      const globalIndex = products.length;
      const price = Math.round(subcategory.basePrice * priceFactors[rank] / 100) * 100;
      const image = writeProductIllustration(root, { id, name, brand: brand.nom, subcategoryId: subcategory.id, subcategoryName: subcategoryRecord.nom });
      products.push({
        id,
        name,
        brand: brand.nom,
        brandId,
        category: categoryName,
        categoryId,
        subcategory: subcategoryRecord.nom,
        subcategoryId: subcategory.id,
        price,
        stock: globalIndex % 29 === 0 ? 1 + (globalIndex % 3) : 5 + ((globalIndex * 7) % 43),
        rating: Number((3.5 + ((globalIndex * 7) % 15) / 10).toFixed(1)),
        characteristics: characteristics(subcategory.kind, rank, model),
        promotions: [],
        image,
        imageSource: 'Illustration vectorielle originale NOVA',
        imageIndicative: true,
        emoji: ['✦', '◈', '⌘', '◉', '♫', '▣'][globalIndex % 6],
        color: ['#e8eadc', '#dce7e8', '#e7dfeb', '#ece1d9', '#dfe9df', '#e9e3d8'][globalIndex % 6]
      });
    });
  }
}

const productIds = new Set(products.map((product) => product.id));
if (productIds.size !== products.length) {
  const duplicates = products.filter((product, index) => products.findIndex((other) => other.id === product.id) !== index);
  throw new Error(`Des identifiants produit sont dupliqués: ${duplicates.map((product) => `${product.id} (${product.name})`).join(', ')}`);
}
for (const subcategory of subcategories) {
  const count = products.filter((product) => product.subcategoryId === subcategory.id).length;
  const modelBrands = new Set(products.filter((product) => product.subcategoryId === subcategory.id).map((product) => product.brandId));
  if (count !== 15 || modelBrands.size !== 3) throw new Error(`Exigence non satisfaite pour ${subcategory.id}: 15 produits sur 3 marques attendus.`);
}

const promotions = [
  { id: 'mobile-category-discount', type: 'category_discount', value: 5, categories: ['cat-mobiles'], startsAt: '2025-01-01T00:00:00+01:00', endsAt: '2027-12-31T23:59:59+01:00', label: 'Semaine mobile', description: '5 % de réduction sur tous les produits de la catégorie Mobiles.' },
  { id: 'samsung-brand-discount', type: 'brand_discount', value: 5, brands: ['brand-samsung'], startsAt: '2025-01-01T00:00:00+01:00', endsAt: '2027-12-31T23:59:59+01:00', label: 'Sélection Samsung', description: '5 % de réduction sur tous les produits Samsung.' },
  { id: 'pc-percent-1', type: 'percentage', value: 8, products: [], startsAt: '2025-01-01T00:00:00+01:00', endsAt: '2027-12-31T23:59:59+01:00', label: 'Offre informatique', description: '8 % de réduction sur les produits ciblés.' },
  { id: 'flash-sale-1', type: 'flash_sale', value: 12, products: [], startsAt: '2025-01-01T00:00:00+01:00', endsAt: '2027-12-31T23:59:59+01:00', label: 'Vente flash NOVA', description: 'Vente flash valable jusqu’au 31 décembre 2027.' },
  { id: 'student-perk', type: 'customer_discount', value: 7, customerType: 'etudiant', startsAt: '2025-01-01T00:00:00+01:00', endsAt: '2027-12-31T23:59:59+01:00', label: 'Tarif étudiant', description: '7 % de réduction pour les clients étudiants.' },
  { id: 'premium-perk', type: 'customer_discount', value: 5, customerType: 'premium', startsAt: '2025-01-01T00:00:00+01:00', endsAt: '2027-12-31T23:59:59+01:00', label: 'Avantage Premium', description: '5 % de réduction pour les clients Premium.' },
  { id: 'nova10', type: 'coupon', value: 10, code: 'NOVA10', products: [], categories: [], startsAt: '2025-01-01T00:00:00+01:00', endsAt: '2027-12-31T23:59:59+01:00', label: 'Code NOVA10', description: '10 % de réduction sur le panier avec le code NOVA10.' },
  { id: 'free-shipping', type: 'free_shipping', value: 20000, startsAt: '2025-01-01T00:00:00+01:00', endsAt: '2027-12-31T23:59:59+01:00', label: 'Livraison offerte', description: 'Livraison offerte dès 20 000 DA d’achat.' }
];

products.forEach((product, index) => {
  if (index % 37 === 0) {
    promotions[2].products.push(product.id);
    product.promotions.push(promotions[2].id);
  }
  if (index % 41 === 0) {
    promotions[3].products.push(product.id);
    product.promotions.push(promotions[3].id);
  }
});

const bundleLaptop = products.find((product) => product.subcategoryId === 'sub-pc-portables' && product.brandId === 'brand-lenovo');
const bundleEarbuds = products.find((product) => product.subcategoryId === 'sub-ecouteurs' && product.brandId === 'brand-apple');
promotions.push({
  id: 'pc-ecouteurs-pack',
  type: 'bundle',
  value: bundleLaptop.price + bundleEarbuds.price - 10000,
  products: [bundleLaptop.id, bundleEarbuds.id],
  startsAt: '2025-01-01T00:00:00+01:00',
  endsAt: '2027-12-31T23:59:59+01:00',
  label: 'Pack PC + écouteurs',
  description: `${bundleLaptop.name} et ${bundleEarbuds.name} à prix réduit.`
});

const customers = [
  ['customer-001', 'Nadia Benali', 'standard'],
  ['customer-002', 'Yacine Haddad', 'etudiant'],
  ['customer-003', 'Lina Mansouri', 'premium'],
  ['customer-004', 'Sofiane Kaci', 'standard'],
  ['customer-005', 'Meriem Boudiaf', 'etudiant'],
  ['customer-006', 'Amine Rahmani', 'premium']
].map(([id, nom, type], index) => ({
  id,
  nom,
  type,
  purchases: [products[(index * 71) % products.length].id, products[(index * 71 + 13) % products.length].id]
}));

const output = { brands, categories, customers, promotions, products };
fs.writeFileSync(dataPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');

const illustrationDirectory = path.join(root, 'assets', 'illustrations');
const referencedIllustrations = new Set(products.map((product) => path.basename(product.image)));
for (const fileName of fs.readdirSync(illustrationDirectory)) {
  if (fileName.endsWith('.svg') && !referencedIllustrations.has(fileName)) {
    fs.unlinkSync(path.join(illustrationDirectory, fileName));
  }
}

console.log(`Catalogue généré: ${products.length} produits, ${brands.length} marques, ${categories.filter((item) => item.parent).length} sous-catégories.`);

const ontologyGenerator = path.join(__dirname, 'generate-ontology.js');
const result = spawnSync(process.execPath, [ontologyGenerator], { cwd: root, stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status !== 0) process.exitCode = result.status || 1;
