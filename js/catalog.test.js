const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data', 'products.json'), 'utf8'));

function filesUnder(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(fullPath) : [fullPath];
  });
}

test('catalogue has exactly 15 products and three brands in each selected subcategory', () => {
  const subcategories = catalog.categories.filter((category) => category.parent);
  assert.deepEqual(subcategories.map((category) => category.id).sort(), [
    'sub-consoles',
    'sub-ecouteurs',
    'sub-pc-de-bureau',
    'sub-pc-portables',
    'sub-smartphones',
    'sub-tablettes',
    'sub-televiseurs'
  ]);
  assert.equal(catalog.products.length, 105);
  assert.equal(catalog.brands.length, 10);
  for (const subcategory of subcategories) {
    const products = catalog.products.filter((product) => product.subcategoryId === subcategory.id);
    assert.equal(products.length, 15, `${subcategory.nom} should have exactly 15 products`);
    assert.equal(new Set(products.map((product) => product.brandId)).size, 3, `${subcategory.nom} should cover three brands`);
  }
});

test('product names and IDs are unique and all references resolve', () => {
  const productIds = new Set(catalog.products.map((product) => product.id));
  assert.equal(productIds.size, catalog.products.length);
  assert.equal(new Set(catalog.products.map((product) => product.name)).size, catalog.products.length);

  const brandIds = new Set(catalog.brands.map((brand) => brand.id));
  const categoryIds = new Set(catalog.categories.map((category) => category.id));
  for (const product of catalog.products) {
    assert.ok(brandIds.has(product.brandId), `${product.id} has an unknown brand`);
    assert.ok(categoryIds.has(product.categoryId), `${product.id} has an unknown category`);
    assert.ok(categoryIds.has(product.subcategoryId), `${product.id} has an unknown subcategory`);
    assert.equal(product.image, `assets/illustrations/${product.subcategoryId}.svg`);
    assert.ok(fs.existsSync(path.join(root, product.image)), `${product.id} illustration exists`);
    assert.equal(product.imageIndicative, true);
    assert.equal(product.imageSource, 'Illustration vectorielle originale NOVA');
    assert.equal(product.imageUnavailable, undefined);
    assert.ok(Object.hasOwn(product, 'imageSource'));
    assert.ok(Number.isFinite(product.price) && product.price > 0);
    assert.ok(Number.isInteger(product.stock) && product.stock >= 0);
    assert.ok(Number.isFinite(product.rating) && product.rating >= 3.5 && product.rating <= 4.9);
  }
});

test('products share one generated vector illustration per subcategory', () => {
  const subcategoryImages = new Set(catalog.products.map((product) => product.image));
  assert.equal(subcategoryImages.size, 7);
  assert.equal(subcategoryImages.size, new Set(catalog.categories.filter((category) => category.parent).map((category) => `assets/illustrations/${category.id}.svg`)).size);
  for (const product of catalog.products) {
    const svg = fs.readFileSync(path.join(root, product.image), 'utf8');
    assert.match(svg, /<svg\b/);
    assert.match(svg, /visuel indicatif, pas une photographie/);
  }
});

test('assets contain no raster photographs', () => {
  const rasterExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
  const rasterFiles = filesUnder(path.join(root, 'assets'))
    .filter((file) => rasterExtensions.has(path.extname(file).toLowerCase()));
  assert.deepEqual(rasterFiles, []);
});

test('promotions use valid scopes and flash sales end in 2027', () => {
  const promotionById = new Map(catalog.promotions.map((promotion) => [promotion.id, promotion]));
  const productIds = new Set(catalog.products.map((product) => product.id));
  const brandIds = new Set(catalog.brands.map((brand) => brand.id));
  const categoryIds = new Set(catalog.categories.map((category) => category.id));

  for (const promotion of catalog.promotions) {
    if (promotion.type === 'flash_sale') assert.match(promotion.endsAt, /^2027-12-31/);
    for (const id of promotion.products || []) assert.ok(productIds.has(id), `${promotion.id} references an unknown product`);
    for (const id of promotion.brands || []) assert.ok(brandIds.has(id), `${promotion.id} references an unknown brand`);
    for (const id of promotion.categories || []) assert.ok(categoryIds.has(id), `${promotion.id} references an unknown category`);
  }
  for (const product of catalog.products) {
    for (const promotionId of product.promotions) {
      const promotion = promotionById.get(promotionId);
      assert.ok(promotion, `${product.id} references an unknown promotion`);
      assert.ok(['percentage', 'flash_sale', 'bundle'].includes(promotion.type));
    }
  }
});

test('customers have valid product purchases and all product types have required fields', () => {
  const productIds = new Set(catalog.products.map((product) => product.id));
  assert.ok(catalog.customers.length >= 6);
  for (const customer of catalog.customers) {
    assert.ok(['standard', 'etudiant', 'premium'].includes(customer.type));
    assert.ok(customer.purchases.length >= 1 && customer.purchases.length <= 3);
    for (const productId of customer.purchases) assert.ok(productIds.has(productId));
  }
  assert.ok(catalog.products.every((product) => product.characteristics && typeof product.characteristics === 'object'));
});
