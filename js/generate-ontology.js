const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dataPath = path.join(root, 'data', 'products.json');
const ontologyDirectory = path.join(root, 'ontologie');
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

const classDefinitions = [
  ['Thing', 'Thing', []],
  ['Produit', 'Produit', ['Thing']],
  ['Categorie', 'Catégorie', ['Thing']],
  ['CategoriePrincipale', 'Catégorie principale', ['Categorie']],
  ['SousCategorie', 'Sous-catégorie', ['Categorie']],
  ['Marque', 'Marque', ['Thing']],
  ['Client', 'Client', ['Thing']],
  ['ClientStandard', 'Client standard', ['Client']],
  ['ClientEtudiant', 'Client étudiant', ['Client']],
  ['ClientPremium', 'Client premium', ['Client']],
  ['Promotion', 'Promotion', ['Thing']],
  ['ReductionPourcentage', 'Réduction en pourcentage', ['Promotion']],
  ['VenteFlash', 'Vente flash', ['ReductionPourcentage']],
  ['Pack', 'Pack', ['Promotion']],
  ['ReductionCategorie', 'Réduction catégorie', ['ReductionPourcentage']],
  ['ReductionMarque', 'Réduction marque', ['ReductionPourcentage']],
  ['ReductionClient', 'Réduction client', ['Promotion']],
  ['CodePromo', 'Code promo', ['Promotion']],
  ['LivraisonOfferte', 'Livraison offerte', ['Promotion']],
  ['Informatique', 'Informatique', ['Produit']],
  ['PCPortable', 'PC portable', ['Informatique']],
  ['PCDeBureau', 'PC de bureau', ['Informatique']],
  ['Mobile', 'Mobile', ['Produit']],
  ['Smartphone', 'Smartphone', ['Mobile']],
  ['Tablette', 'Tablette', ['Mobile']],
  ['Audio', 'Audio', ['Produit']],
  ['Ecouteur', 'Écouteur', ['Audio']],
  ['Gaming', 'Gaming', ['Produit']],
  ['Console', 'Console', ['Gaming']],
  ['TVImage', 'TV et image', ['Produit']],
  ['Televiseur', 'Téléviseur', ['TVImage']],
  ['ProduitEnPromotion', 'Produit en promotion', ['Produit']],
  ['ProduitApple', 'Produit Apple', ['Produit']],
  ['ProduitAbordable', 'Produit abordable', ['Produit']],
  ['ProduitStockFaible', 'Produit à stock faible', ['Produit']],
  ['ProduitTresNote', 'Produit très bien noté', ['Produit']],
  ['ProduitAudioEnPromotion', 'Produit audio en promotion', ['Audio', 'ProduitEnPromotion']],
  ['ClientAcheteurApple', 'Client acheteur Apple', ['Client']],
  ['OffreEtudiante', 'Offre étudiante', ['Promotion']]
];
const classes = classDefinitions.map(([id, label, parents]) => ({ id, label, parents }));
const classMap = new Map(classes.map((item) => [item.id, item]));
const categoryClassMap = {
  Informatique: 'Informatique',
  Mobiles: 'Mobile',
  Audio: 'Audio',
  Gaming: 'Gaming',
  'TV & image': 'TVImage'
};
const subcategoryClassMap = {
  'PC portables': 'PCPortable',
  'PC de bureau': 'PCDeBureau',
  Smartphones: 'Smartphone',
  Tablettes: 'Tablette',
  Écouteurs: 'Ecouteur',
  Consoles: 'Console',
  Téléviseurs: 'Televiseur'
};
const promotionClassMap = {
  percentage: 'ReductionPourcentage',
  flash_sale: 'VenteFlash',
  bundle: 'Pack',
  category_discount: 'ReductionCategorie',
  brand_discount: 'ReductionMarque',
  customer_discount: 'ReductionClient',
  coupon: 'CodePromo',
  free_shipping: 'LivraisonOfferte'
};
const objectProperties = [
  { id: 'aMarque', label: 'a marque', domain: 'Produit', range: 'Marque', functional: true },
  { id: 'appartientASousCategorie', label: 'appartient à une sous-catégorie', domain: 'Produit', range: 'SousCategorie', functional: true },
  { id: 'sousCategorieDe', label: 'sous-catégorie de', domain: 'SousCategorie', range: 'CategoriePrincipale', transitive: true },
  { id: 'beneficieDe', label: 'bénéficie de', domain: 'Produit', range: 'Promotion', inverse: 'beneficieAu' },
  { id: 'beneficieAu', label: 'bénéficie à', domain: 'Promotion', range: 'Produit', inverse: 'beneficieDe' },
  { id: 'cible', label: 'cible', domain: 'Promotion', range: 'Thing' },
  { id: 'cibleProduit', label: 'cible produit', domain: 'Promotion', range: 'Produit', subPropertyOf: 'cible' },
  { id: 'cibleCategorie', label: 'cible catégorie', domain: 'Promotion', range: 'Categorie', subPropertyOf: 'cible' },
  { id: 'cibleMarque', label: 'cible marque', domain: 'Promotion', range: 'Marque', subPropertyOf: 'cible' },
  { id: 'cibleClient', label: 'cible client', domain: 'Promotion', range: 'Client', subPropertyOf: 'cible' },
  { id: 'achete', label: 'achète', domain: 'Client', range: 'Produit', inverse: 'achetePar' },
  { id: 'achetePar', label: 'acheté par', domain: 'Produit', range: 'Client', inverse: 'achete' }
];
const dataProperties = [
  { id: 'aPrix', label: 'a prix', domain: 'Produit', range: 'xsd:decimal', functional: true },
  { id: 'aStock', label: 'a stock', domain: 'Produit', range: 'xsd:integer', functional: true },
  { id: 'aNote', label: 'a note', domain: 'Produit', range: 'xsd:decimal', functional: true },
  { id: 'nom', label: 'nom', domain: 'Thing', range: 'xsd:string', functional: true },
  { id: 'paysOrigine', label: 'pays d’origine', domain: 'Marque', range: 'xsd:string', functional: true },
  { id: 'aDateDebut', label: 'date de début', domain: 'Promotion', range: 'xsd:dateTime', functional: true },
  { id: 'aDateFin', label: 'date de fin', domain: 'Promotion', range: 'xsd:dateTime', functional: true },
  { id: 'aPourcentage', label: 'pourcentage', domain: 'Promotion', range: 'xsd:decimal', functional: true },
  { id: 'aCode', label: 'code', domain: 'CodePromo', range: 'xsd:string', functional: true },
  { id: 'aValeurPromotion', label: 'valeur de promotion', domain: 'Promotion', range: 'xsd:decimal', functional: true },
  ...[...new Set(data.products.flatMap((product) => Object.keys(product.characteristics || {})))].map((key) => ({
    id: `caracteristique_${key.replace(/[^a-zA-Z0-9_]/g, '_')}`,
    label: key,
    domain: 'Produit',
    range: 'xsd:string',
    functional: true
  }))
];
const restrictions = [
  { class: 'Produit', property: 'aMarque', kind: 'exactly', cardinality: 1, filler: 'Marque' },
  { class: 'Produit', property: 'appartientASousCategorie', kind: 'exactly', cardinality: 1, filler: 'SousCategorie' },
  { class: 'Produit', property: 'aPrix', kind: 'exactly', cardinality: 1, datatype: 'xsd:decimal' },
  { class: 'Produit', property: 'aStock', kind: 'exactly', cardinality: 1, datatype: 'xsd:integer' },
  { class: 'Produit', property: 'aNote', kind: 'exactly', cardinality: 1, datatype: 'xsd:decimal' }
];
const disjointClasses = [
  ['Informatique', 'Mobile', 'Audio', 'Gaming', 'TVImage'],
  ['ClientStandard', 'ClientEtudiant', 'ClientPremium'],
  ['Smartphone', 'Console']
];
const equivalentClasses = [
  { id: 'ProduitEnPromotion', dl: 'Produit ⊓ ∃beneficieDe.Promotion', rule: { kind: 'objectExists', base: 'Produit', property: 'beneficieDe', filler: 'Promotion' } },
  { id: 'ProduitApple', dl: 'Produit ⊓ ∃aMarque.{Apple}', rule: { kind: 'objectNominal', base: 'Produit', property: 'aMarque', individual: data.brands.find((brand) => brand.nom === 'Apple')?.id } },
  { id: 'ProduitAbordable', dl: 'Produit ⊓ ∃aPrix.(≤ 20000)', rule: { kind: 'dataMax', base: 'Produit', property: 'aPrix', value: 20000 } },
  { id: 'ProduitStockFaible', dl: 'Produit ⊓ ∃aStock.(≤ 3)', rule: { kind: 'dataMax', base: 'Produit', property: 'aStock', value: 3 } },
  { id: 'ProduitTresNote', dl: 'Produit ⊓ ∃aNote.(≥ 4.8)', rule: { kind: 'dataMin', base: 'Produit', property: 'aNote', value: 4.8 } },
  { id: 'ProduitAudioEnPromotion', dl: 'Audio ⊓ ProduitEnPromotion', rule: { kind: 'intersection', classes: ['Audio', 'ProduitEnPromotion'] } },
  { id: 'ClientAcheteurApple', dl: 'Client ⊓ ∃achete.ProduitApple', rule: { kind: 'objectExists', base: 'Client', property: 'achete', filler: 'ProduitApple' } },
  { id: 'OffreEtudiante', dl: 'Promotion ⊓ ∃cible.ClientEtudiant', rule: { kind: 'objectExists', base: 'Promotion', property: 'cible', filler: 'ClientEtudiant' } }
];
const axioms = [
  { dl: 'Produit ⊑ Thing', turtle: ':Produit rdfs:subClassOf owl:Thing .' },
  { dl: 'PCPortable ⊑ Informatique ⊑ Produit', turtle: ':PCPortable rdfs:subClassOf :Informatique . :Informatique rdfs:subClassOf :Produit .' },
  { dl: 'Smartphone ⊑ Mobile ⊑ Produit', turtle: ':Smartphone rdfs:subClassOf :Mobile . :Mobile rdfs:subClassOf :Produit .' },
  { dl: 'Console ⊑ Gaming ⊑ Produit', turtle: ':Console rdfs:subClassOf :Gaming . :Gaming rdfs:subClassOf :Produit .' },
  { dl: 'ClientEtudiant ⊑ Client ; ClientPremium ⊑ Client ; ClientStandard ⊑ Client', turtle: ':ClientEtudiant rdfs:subClassOf :Client . :ClientPremium rdfs:subClassOf :Client . :ClientStandard rdfs:subClassOf :Client .' },
  { dl: 'Produit ⊑ (= 1 aMarque.Marque) ⊓ (= 1 appartientASousCategorie.SousCategorie)', turtle: ':Produit rdfs:subClassOf [ a owl:Restriction ; owl:onProperty :aMarque ; owl:qualifiedCardinality "1"^^xsd:nonNegativeInteger ; owl:onClass :Marque ] . :Produit rdfs:subClassOf [ a owl:Restriction ; owl:onProperty :appartientASousCategorie ; owl:qualifiedCardinality "1"^^xsd:nonNegativeInteger ; owl:onClass :SousCategorie ] .' },
  { dl: 'Informatique ⊓ Mobile ⊑ ⊥ ; Audio ⊓ Gaming ⊑ ⊥ ; Smartphone ⊓ Console ⊑ ⊥', turtle: ':Informatique owl:disjointWith :Mobile, :Audio, :Gaming, :TVImage . :Audio owl:disjointWith :Gaming, :TVImage . :Smartphone owl:disjointWith :Console .' },
  { dl: 'appartientASousCategorie o sousCategorieDe o inverse(cibleCategorie) ⊑ beneficieDe', turtle: ':beneficieDe owl:propertyChainAxiom (:appartientASousCategorie :sousCategorieDe [ owl:inverseOf :cibleCategorie ]) .' },
  { dl: 'aMarque o inverse(cibleMarque) ⊑ beneficieDe', turtle: ':beneficieDe owl:propertyChainAxiom (:aMarque [ owl:inverseOf :cibleMarque ]) .' },
  ...equivalentClasses.map((item) => ({ dl: `${item.id} ≡ ${item.dl}`, turtle: `:${item.id} owl:equivalentClass [ ${turtleClassExpression(item)} ] .` }))
];

function turtleClassExpression(definition) {
  const rule = definition.rule;
  if (rule.kind === 'objectExists') return `a owl:Class ; owl:intersectionOf ( :${rule.base} [ a owl:Restriction ; owl:onProperty :${rule.property} ; owl:someValuesFrom :${rule.filler} ] )`;
  if (rule.kind === 'objectNominal') return `a owl:Class ; owl:intersectionOf ( :Produit [ a owl:Restriction ; owl:onProperty :aMarque ; owl:hasValue :${rule.individual} ] )`;
  if (rule.kind === 'dataMax') {
    const datatype = rule.property === 'aStock' ? 'xsd:integer' : 'xsd:decimal';
    return `a owl:Class ; owl:intersectionOf ( :${rule.base} [ a owl:Restriction ; owl:onProperty :${rule.property} ; owl:someValuesFrom [ a rdfs:Datatype ; owl:onDatatype ${datatype} ; owl:withRestrictions ( [ xsd:maxInclusive "${rule.value}"^^${datatype} ] ) ] ] )`;
  }
  if (rule.kind === 'dataMin') return `a owl:Class ; owl:intersectionOf ( :${rule.base} [ a owl:Restriction ; owl:onProperty :${rule.property} ; owl:someValuesFrom [ a rdfs:Datatype ; owl:onDatatype xsd:decimal ; owl:withRestrictions ( [ xsd:minInclusive "${rule.value}"^^xsd:decimal ] ) ] ] )`;
  if (rule.kind === 'intersection') return `a owl:Class ; owl:intersectionOf ( :${rule.classes[0]} :${rule.classes[1]} )`;
  return '';
}

const brandsById = new Map(data.brands.map((item) => [item.id, item]));
const categoriesById = new Map(data.categories.map((item) => [item.id, item]));
const promotionsById = new Map(data.promotions.map((item) => [item.id, item]));
const individuals = [];
const typeAssertions = [];
const objectAssertions = [];
const dataAssertions = [];

function addIndividual(item) {
  individuals.push(item);
}
function addType(subject, type) {
  typeAssertions.push({ subject, type });
}
function addObject(subject, property, object) {
  objectAssertions.push({ subject, property, object });
}
function addData(subject, property, value, datatype = 'xsd:string') {
  dataAssertions.push({ subject, property, value: String(value), datatype });
}

for (const brand of data.brands) {
  addIndividual({ id: brand.id, label: brand.nom, kind: 'Marque' });
  addType(brand.id, 'Marque');
  addData(brand.id, 'nom', brand.nom);
  addData(brand.id, 'paysOrigine', brand.pays);
}
for (const category of data.categories) {
  addIndividual({ id: category.id, label: category.nom, kind: category.parent ? 'SousCategorie' : 'CategoriePrincipale' });
  addType(category.id, 'Categorie');
  addType(category.id, category.parent ? 'SousCategorie' : 'CategoriePrincipale');
  addData(category.id, 'nom', category.nom);
  if (category.parent) addObject(category.id, 'sousCategorieDe', category.parent);
}
for (const product of data.products) {
  addIndividual({ id: product.id, label: product.name, kind: 'Produit' });
  addType(product.id, 'Produit');
  addType(product.id, categoryClassMap[product.category] || 'Produit');
  addType(product.id, subcategoryClassMap[product.subcategory] || 'Produit');
  addObject(product.id, 'aMarque', product.brandId);
  addObject(product.id, 'appartientASousCategorie', product.subcategoryId);
  addData(product.id, 'nom', product.name);
  addData(product.id, 'aPrix', product.price, 'xsd:decimal');
  addData(product.id, 'aStock', product.stock, 'xsd:integer');
  addData(product.id, 'aNote', product.rating, 'xsd:decimal');
  for (const [key, value] of Object.entries(product.characteristics || {})) {
    addData(product.id, `caracteristique_${key.replace(/[^a-zA-Z0-9_]/g, '_')}`, value);
  }
}
for (const customer of data.customers) {
  addIndividual({ id: customer.id, label: customer.nom, kind: 'Client' });
  addType(customer.id, 'Client');
  addType(customer.id, customer.type === 'premium' ? 'ClientPremium' : customer.type === 'etudiant' ? 'ClientEtudiant' : 'ClientStandard');
  addData(customer.id, 'nom', customer.nom);
  for (const productId of customer.purchases) addObject(customer.id, 'achete', productId);
}
for (const promotion of data.promotions) {
  addIndividual({ id: promotion.id, label: promotion.label, kind: 'Promotion' });
  addType(promotion.id, 'Promotion');
  addType(promotion.id, promotionClassMap[promotion.type] || 'Promotion');
  addData(promotion.id, 'nom', promotion.label);
  addData(promotion.id, 'aDateDebut', promotion.startsAt, 'xsd:dateTime');
  addData(promotion.id, 'aDateFin', promotion.endsAt, 'xsd:dateTime');
  if (typeof promotion.value === 'number') {
    addData(promotion.id, 'aValeurPromotion', promotion.value, 'xsd:decimal');
    if (['percentage', 'flash_sale', 'category_discount', 'brand_discount', 'customer_discount'].includes(promotion.type)) {
      addData(promotion.id, 'aPourcentage', promotion.value, 'xsd:decimal');
    }
  }
  if (promotion.code) addData(promotion.id, 'aCode', promotion.code);

  if (['percentage', 'flash_sale', 'bundle'].includes(promotion.type)) {
    for (const productId of promotion.products || []) addObject(promotion.id, 'cibleProduit', productId);
    for (const product of data.products.filter((item) => item.promotions.includes(promotion.id))) addObject(product.id, 'beneficieDe', promotion.id);
  } else if (promotion.type === 'category_discount') {
    for (const categoryId of promotion.categories || []) addObject(promotion.id, 'cibleCategorie', categoryId);
  } else if (promotion.type === 'brand_discount') {
    for (const brandId of promotion.brands || []) addObject(promotion.id, 'cibleMarque', brandId);
  } else if (promotion.type === 'customer_discount') {
    const audienceType = promotion.customerType === 'etudiant' ? 'ClientEtudiant' : promotion.customerType === 'premium' ? 'ClientPremium' : 'ClientStandard';
    const audienceId = `audience-${promotion.customerType}`;
    if (!individuals.some((item) => item.id === audienceId)) {
      addIndividual({ id: audienceId, label: `Clients ${promotion.customerType}`, kind: audienceType });
      addType(audienceId, audienceType);
      addType(audienceId, 'Client');
      addData(audienceId, 'nom', `Clients ${promotion.customerType}`);
    }
    addObject(promotion.id, 'cibleClient', audienceId);
  }
}

const rules = [
  { id: 'rule-specific-benefit', kind: 'directPromotion', promotionTypes: ['percentage', 'flash_sale', 'bundle'], description: 'Les promotions de produit et packs nomment explicitement leurs produits cibles.' },
  { id: 'rule-category-benefit', kind: 'categoryPromotion', description: 'Un produit bénéficie d’une réduction si sa catégorie (ou sa catégorie parente) est ciblée.' },
  { id: 'rule-brand-benefit', kind: 'brandPromotion', description: 'Un produit bénéficie d’une réduction si sa marque est ciblée.' }
];
const model = {
  ontology: 'https://nova.example/ontology#',
  label: 'NOVA - Ontologie e-commerce',
  classes,
  objectProperties,
  dataProperties,
  restrictions,
  disjointClasses,
  equivalentClasses,
  axioms,
  rules,
  individuals,
  typeAssertions,
  objectAssertions,
  dataAssertions,
  incoherentTest: {
    id: 'test-smartphone-console',
    label: 'Individu de test incohérent',
    types: ['Smartphone', 'Console']
  }
};

function iri(id) {
  return id === 'Thing' ? 'owl:Thing' : `:${id}`;
}
function escapeTurtle(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}
function literal(value, datatype) {
  return `"${escapeTurtle(value)}"^^${datatype}`;
}

function renderTurtle(includeIncoherent = false) {
  const lines = [
    '@prefix : <https://nova.example/ontology#> .',
    '@prefix owl: <http://www.w3.org/2002/07/owl#> .',
    '@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .',
    '@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .',
    '@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .',
    '',
    ':NOVA a owl:Ontology ; rdfs:label "NOVA - Ontologie e-commerce"@fr .',
    '',
    '# Classes',
    ...classes.filter((item) => item.id !== 'Thing').map((item) => `:${item.id} a owl:Class ; rdfs:label "${escapeTurtle(item.label)}"@fr${item.parents.length ? ` ; rdfs:subClassOf ${item.parents.map(iri).join(', ')}` : ''} .`),
    '',
    '# Disjonctions'
  ];
  for (const group of disjointClasses) {
    for (let left = 0; left < group.length; left += 1) {
      for (let right = left + 1; right < group.length; right += 1) {
        lines.push(`${iri(group[left])} owl:disjointWith ${iri(group[right])} .`);
      }
    }
  }
  lines.push('', '# Rôles objets');
  for (const property of objectProperties) {
    lines.push(`${iri(property.id)} a owl:ObjectProperty ; rdfs:domain ${iri(property.domain)} ; rdfs:range ${iri(property.range)}${property.functional ? ' ; a owl:FunctionalProperty' : ''}${property.transitive ? ' ; a owl:TransitiveProperty' : ''}${property.inverse ? ` ; owl:inverseOf ${iri(property.inverse)}` : ''}${property.subPropertyOf ? ` ; rdfs:subPropertyOf ${iri(property.subPropertyOf)}` : ''} .`);
  }
  lines.push('', '# Chaînes de propriétés : bénéfices inférés à partir des cibles');
  lines.push(':beneficieDe owl:propertyChainAxiom (:appartientASousCategorie :sousCategorieDe [ owl:inverseOf :cibleCategorie ]) .');
  lines.push(':beneficieDe owl:propertyChainAxiom (:appartientASousCategorie [ owl:inverseOf :cibleCategorie ]) .');
  lines.push(':beneficieDe owl:propertyChainAxiom (:aMarque [ owl:inverseOf :cibleMarque ]) .');
  lines.push('', '# Propriétés de données');
  for (const property of dataProperties) {
    lines.push(`${iri(property.id)} a owl:DatatypeProperty ; rdfs:domain ${iri(property.domain)} ; rdfs:range ${property.range}${property.functional ? ' ; a owl:FunctionalProperty' : ''} .`);
  }
  lines.push('', '# Restrictions cardinalitaires sur Produit');
  for (const restriction of restrictions) {
    if (restriction.filler) {
      lines.push(`:Produit rdfs:subClassOf [ a owl:Restriction ; owl:onProperty ${iri(restriction.property)} ; owl:qualifiedCardinality "${restriction.cardinality}"^^xsd:nonNegativeInteger ; owl:onClass ${iri(restriction.filler)} ] .`);
    } else {
      lines.push(`:Produit rdfs:subClassOf [ a owl:Restriction ; owl:onProperty ${iri(restriction.property)} ; owl:cardinality "${restriction.cardinality}"^^xsd:nonNegativeInteger ] .`);
    }
  }
  lines.push('', '# Concepts définis');
  for (const definition of equivalentClasses) {
    lines.push(`:${definition.id} owl:equivalentClass [ ${turtleClassExpression(definition)} ] .`);
  }
  lines.push('', '# ABox : individus et types');
  for (const individual of individuals) {
    lines.push(`${iri(individual.id)} a owl:NamedIndividual ; rdfs:label "${escapeTurtle(individual.label)}"@fr .`);
  }
  for (const assertion of typeAssertions) lines.push(`${iri(assertion.subject)} a ${iri(assertion.type)} .`);
  lines.push('', '# ABox : rôles');
  for (const assertion of objectAssertions) lines.push(`${iri(assertion.subject)} ${iri(assertion.property)} ${iri(assertion.object)} .`);
  lines.push('', '# ABox : propriétés de données');
  for (const assertion of dataAssertions) lines.push(`${iri(assertion.subject)} ${iri(assertion.property)} ${literal(assertion.value, assertion.datatype)} .`);
  if (includeIncoherent) {
    lines.push('', '# Assertion volontairement incohérente : un individu est Smartphone et Console.');
    lines.push(':test-smartphone-console a owl:NamedIndividual, :Smartphone, :Console .');
  }
  return `${lines.join('\n')}\n`;
}

fs.mkdirSync(ontologyDirectory, { recursive: true });
fs.writeFileSync(path.join(ontologyDirectory, 'ontology.json'), `${JSON.stringify(model, null, 2)}\n`, 'utf8');
fs.writeFileSync(path.join(ontologyDirectory, 'nova.ttl'), renderTurtle(false), 'utf8');
fs.writeFileSync(path.join(ontologyDirectory, 'nova-test-incoherent.ttl'), renderTurtle(true), 'utf8');
fs.writeFileSync(path.join(ontologyDirectory, 'ontology-test-incoherent.json'), `${JSON.stringify({
  ...model,
  individuals: [...individuals, { id: model.incoherentTest.id, label: model.incoherentTest.label, kind: 'Produit' }],
  typeAssertions: [...typeAssertions, ...model.incoherentTest.types.map((type) => ({ subject: model.incoherentTest.id, type }))],
  dataAssertions: [...dataAssertions, { subject: model.incoherentTest.id, property: 'aPrix', value: '1000', datatype: 'xsd:decimal' }, { subject: model.incoherentTest.id, property: 'aStock', value: '1', datatype: 'xsd:integer' }, { subject: model.incoherentTest.id, property: 'aNote', value: '5', datatype: 'xsd:decimal' }],
  objectAssertions: [...objectAssertions, { subject: model.incoherentTest.id, property: 'aMarque', object: data.brands[0].id }, { subject: model.incoherentTest.id, property: 'appartientASousCategorie', object: data.categories.find((category) => category.parent)?.id }]
}, null, 2)}\n`, 'utf8');

console.log(`Ontologie générée : ${individuals.length} individus, ${classes.length} classes, ${equivalentClasses.length} concepts définis.`);
