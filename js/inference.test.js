const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { createReasoner, incoherentVariant } = require('./inference.js');

const root = path.resolve(__dirname, '..');
const ontology = JSON.parse(fs.readFileSync(path.join(root, 'ontologie', 'ontology.json'), 'utf8'));
const data = JSON.parse(fs.readFileSync(path.join(root, 'data', 'products.json'), 'utf8'));

test('catalogue references and promotion scopes are valid', () => {
  const productIds = new Set(data.products.map((product) => product.id));
  const brandIds = new Set(data.brands.map((brand) => brand.id));
  const categoryIds = new Set(data.categories.map((category) => category.id));
  const broadPromotionIds = new Set(data.promotions
    .filter((promotion) => ['category_discount', 'brand_discount'].includes(promotion.type))
    .map((promotion) => promotion.id));

  for (const product of data.products) {
    assert.ok(brandIds.has(product.brandId), `${product.id} has a brand ID`);
    assert.ok(categoryIds.has(product.categoryId), `${product.id} has a category ID`);
    assert.ok(categoryIds.has(product.subcategoryId), `${product.id} has a subcategory ID`);
    assert.ok(product.promotions.every((id) => !broadPromotionIds.has(id)), `${product.id} has no repeated broad discount`);
  }
  for (const promotion of data.promotions.filter((item) => item.type === 'flash_sale')) {
    assert.ok(promotion.endsAt.startsWith('2027-12-31'), `${promotion.id} stays active for the demo`);
  }
  for (const customer of data.customers) {
    assert.ok(customer.purchases.length >= 1 && customer.purchases.length <= 3);
    assert.ok(customer.purchases.every((id) => productIds.has(id)));
  }
});

test('classification preserves the product and category hierarchy', () => {
  const reasoner = createReasoner(ontology);
  assert.equal(reasoner.isSubsumedBy('PCPortable', 'Informatique'), true);
  assert.equal(reasoner.isSubsumedBy('PCPortable', 'Produit'), true);
  assert.equal(reasoner.instances('PCPortable').length, data.products.filter((product) => product.subcategoryId === 'sub-pc-portables').length);
  assert.equal(reasoner.instances('Smartphone').length, data.products.filter((product) => product.subcategoryId === 'sub-smartphones').length);
});

test('category discounts are inferred for every product in that category', () => {
  const reasoner = createReasoner(ontology);
  const mobileProducts = data.products.filter((product) => product.categoryId === 'cat-mobiles');
  assert.equal(mobileProducts.length, 30);
  for (const product of mobileProducts) {
    assert.ok(reasoner.getRelations(product.id, 'beneficieDe').includes('mobile-category-discount'));
  }
  const expectedAudioPromotions = data.products.filter((product) =>
    product.categoryId === 'cat-audio' && reasoner.getRelations(product.id, 'beneficieDe').length > 0);
  assert.equal(reasoner.instances('ProduitAudioEnPromotion').length, expectedAudioPromotions.length);
});

test('brand discounts are inferred without explicit product promotion links', () => {
  const reasoner = createReasoner(ontology);
  const samsungProducts = data.products.filter((product) => product.brandId === 'brand-samsung');
  assert.equal(samsungProducts.length, 20);
  for (const product of samsungProducts) {
    assert.equal(product.promotions.includes('samsung-brand-discount'), false);
    assert.ok(reasoner.getRelations(product.id, 'beneficieDe').includes('samsung-brand-discount'));
  }
});

test('defined concepts return expected products and justifications', () => {
  const reasoner = createReasoner(ontology);
  assert.equal(reasoner.instances('ProduitApple').length, data.products.filter((product) => product.brandId === 'brand-apple').length);
  assert.equal(reasoner.instances('ProduitAbordable').length, data.products.filter((product) => product.price <= 20000).length);
  assert.equal(reasoner.instances('ProduitStockFaible').length, data.products.filter((product) => product.stock <= 3).length);
  assert.equal(reasoner.instances('ProduitTresNote').length, data.products.filter((product) => product.rating >= 4.8).length);
  const appleProductIds = new Set(data.products.filter((product) => product.brandId === 'brand-apple').map((product) => product.id));
  const appleBuyers = data.customers.filter((customer) => customer.purchases.some((id) => appleProductIds.has(id)));
  assert.equal(reasoner.instances('ClientAcheteurApple').length, appleBuyers.length);
  assert.equal(reasoner.instances('OffreEtudiante').length, 1);
  const apple = reasoner.instances('ProduitApple')[0];
  assert.match(apple.types.find((item) => item.id === 'ProduitApple').justification, /hasValue|ProduitApple|aMarque/);
});

test('the production ABox is consistent and the demonstration variant is not', () => {
  assert.deepEqual(createReasoner(ontology).checkConsistency(), { consistent: true, issues: [] });
  const result = createReasoner(incoherentVariant(ontology)).checkConsistency();
  assert.equal(result.consistent, false);
  assert.ok(result.issues.some((issue) => issue.kind === 'disjointness' && issue.individual === 'test-smartphone-console'));
  const generatedVariant = JSON.parse(fs.readFileSync(path.join(root, 'ontologie', 'ontology-test-incoherent.json'), 'utf8'));
  assert.equal(createReasoner(generatedVariant).checkConsistency().consistent, false);
});

test('qualified cardinality violations are reported', () => {
  const invalid = structuredClone(ontology);
  const product = data.products[0];
  const otherBrand = data.brands.find((brand) => brand.id !== product.brandId);
  invalid.objectAssertions.push({ subject: product.id, property: 'aMarque', object: otherBrand.id });
  const result = createReasoner(invalid).checkConsistency();
  assert.equal(result.consistent, false);
  assert.ok(result.issues.some((issue) => issue.kind === 'functionality' && issue.individual === product.id));
});
