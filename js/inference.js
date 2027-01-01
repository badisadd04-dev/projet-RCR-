(function exposeNovaInference(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NovaInference = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function createNovaInference() {
  'use strict';

  function createReasoner(ontology) {
    if (!ontology || !Array.isArray(ontology.classes) || !Array.isArray(ontology.individuals)) {
      throw new TypeError('Ontology invalide : classes et individus sont requis.');
    }

    const classes = new Map(ontology.classes.map((item) => [item.id, item]));
    const individuals = new Map(ontology.individuals.map((item) => [item.id, item]));
    const types = new Map();
    const justifications = new Map();
    const relations = new Map();
    const dataValues = new Map();
    const subclassMap = new Map(ontology.classes.map((item) => [item.id, new Set(item.parents || [])]));
    const objectProperties = new Map((ontology.objectProperties || []).map((property) => [property.id, property]));
    const dataProperties = new Map((ontology.dataProperties || []).map((property) => [property.id, property]));

    function pairKey(subject, property) {
      return `${subject}\u0000${property}`;
    }
    function valueKey(subject, property) {
      return `${subject}\u0000${property}`;
    }
    function valuesFor(map, subject, property) {
      return map.get(valueKey(subject, property)) || new Set();
    }
    function addRelation(subject, property, object) {
      const key = pairKey(subject, property);
      if (!relations.has(key)) relations.set(key, new Set());
      const current = relations.get(key);
      if (current.has(object)) return false;
      current.add(object);
      return true;
    }
    function addType(individual, classId, reason, kind = 'inferred') {
      if (!classes.has(classId)) throw new Error(`Classe inconnue dans l’ontologie : ${classId}`);
      if (!types.has(individual)) types.set(individual, new Set());
      const currentTypes = types.get(individual);
      if (currentTypes.has(classId)) return false;
      currentTypes.add(classId);
      if (!justifications.has(individual)) justifications.set(individual, new Map());
      justifications.get(individual).set(classId, { reason, kind });
      return true;
    }
    function addTypeWithAncestors(individual, classId, reason, kind = 'inferred') {
      let changed = addType(individual, classId, reason, kind);
      for (const parent of subclassMap.get(classId) || []) {
        changed = addTypeWithAncestors(individual, parent, `${classId} ⊑ ${parent}`, 'subsumption') || changed;
      }
      return changed;
    }
    function hasType(individual, classId) {
      return Boolean(types.get(individual)?.has(classId));
    }

    for (const [subclass, parents] of subclassMap) {
      for (const parent of parents) {
        if (!classes.has(parent)) throw new Error(`Classe parente inconnue : ${subclass} ⊑ ${parent}`);
      }
    }
    for (const assertion of ontology.typeAssertions || []) {
      if (!individuals.has(assertion.subject)) throw new Error(`Individu inconnu : ${assertion.subject}`);
      addTypeWithAncestors(assertion.subject, assertion.type, `Type affirmé dans l’ABox : ${assertion.type}`, 'asserted');
    }
    for (const assertion of ontology.objectAssertions || []) {
      addRelation(assertion.subject, assertion.property, assertion.object);
      const property = objectProperties.get(assertion.property);
      if (property?.inverse) addRelation(assertion.object, property.inverse, assertion.subject);
      if (property?.subPropertyOf) addRelation(assertion.subject, property.subPropertyOf, assertion.object);
    }
    for (const assertion of ontology.dataAssertions || []) {
      const key = valueKey(assertion.subject, assertion.property);
      if (!dataValues.has(key)) dataValues.set(key, new Set());
      dataValues.get(key).add(assertion.value);
    }

    function propagateSuperProperties() {
      let changed = true;
      while (changed) {
        changed = false;
        for (const property of objectProperties.values()) {
          if (!property.subPropertyOf) continue;
          for (const item of individuals.keys()) {
            for (const object of valuesFor(relations, item, property.id)) {
              changed = addRelation(item, property.subPropertyOf, object) || changed;
            }
          }
        }
      }
    }
    propagateSuperProperties();

    function inferPromotionBenefits() {
      let changed = false;
      const promotionIds = [...individuals.values()].filter((item) => hasType(item.id, 'Promotion')).map((item) => item.id);
      const productIds = [...individuals.values()].filter((item) => hasType(item.id, 'Produit')).map((item) => item.id);
      for (const promotionId of promotionIds) {
        if (hasType(promotionId, 'ReductionCategorie')) {
          const targets = valuesFor(relations, promotionId, 'cibleCategorie');
          for (const productId of productIds) {
            const subcategories = valuesFor(relations, productId, 'appartientASousCategorie');
            const productCategories = new Set(subcategories);
            for (const subcategory of subcategories) {
              for (const parent of valuesFor(relations, subcategory, 'sousCategorieDe')) productCategories.add(parent);
            }
            if ([...targets].some((target) => productCategories.has(target))) {
              changed = addRelation(productId, 'beneficieDe', promotionId) || changed;
              addRelation(promotionId, 'beneficieAu', productId);
            }
          }
        }
        if (hasType(promotionId, 'ReductionMarque')) {
          const targets = valuesFor(relations, promotionId, 'cibleMarque');
          for (const productId of productIds) {
            const productBrands = valuesFor(relations, productId, 'aMarque');
            if ([...targets].some((target) => productBrands.has(target))) {
              changed = addRelation(productId, 'beneficieDe', promotionId) || changed;
              addRelation(promotionId, 'beneficieAu', productId);
            }
          }
        }
      }
      return changed;
    }

    function evaluateDefinition(definition, individual) {
      const rule = definition.rule;
      if (!rule || !hasType(individual, rule.base || classes.get(definition.id)?.parents?.[0])) return false;
      if (rule.kind === 'intersection') return rule.classes.every((classId) => hasType(individual, classId));
      if (rule.kind === 'objectNominal') return valuesFor(relations, individual, rule.property).has(rule.individual);
      if (rule.kind === 'dataMax' || rule.kind === 'dataMin') {
        return [...valuesFor(dataValues, individual, rule.property)].some((value) => {
          const number = Number(value);
          return Number.isFinite(number) && (rule.kind === 'dataMax' ? number <= rule.value : number >= rule.value);
        });
      }
      if (rule.kind === 'objectExists') {
        return [...valuesFor(relations, individual, rule.property)].some((target) => hasType(target, rule.filler));
      }
      return false;
    }

    function runClassification() {
      let changed = true;
      let safety = 0;
      while (changed) {
        if (++safety > classes.size + 2) throw new Error('Arrêt de sécurité : la classification ne converge pas.');
        changed = inferPromotionBenefits();
        for (const definition of ontology.equivalentClasses || []) {
          for (const individual of individuals.keys()) {
            if (evaluateDefinition(definition, individual)) {
              const rule = definition.rule;
              const why = rule.kind === 'objectNominal'
                ? `${rule.property} = {${rule.individual}}`
                : rule.kind === 'objectExists'
                  ? `∃${rule.property}.${rule.filler}`
                  : rule.kind === 'intersection'
                    ? rule.classes.join(' ⊓ ')
                    : `${rule.property} ${rule.kind === 'dataMax' ? '≤' : '≥'} ${rule.value}`;
              changed = addTypeWithAncestors(individual, definition.id, `Définition ${definition.id} ≡ ${definition.dl} ; vérifié : ${why}`, 'definition') || changed;
            }
          }
        }
      }
    }
    runClassification();

    function getTypes(individual) {
      return [...(types.get(individual) || [])].map((id) => ({
        id,
        label: classes.get(id)?.label || id,
        justification: justifications.get(individual)?.get(id)?.reason || 'Type inféré.',
        kind: justifications.get(individual)?.get(id)?.kind || 'inferred'
      }));
    }
    function instances(conceptIds) {
      const query = Array.isArray(conceptIds) ? conceptIds : [conceptIds];
      if (!query.length) return [];
      for (const concept of query) {
        if (!classes.has(concept)) throw new Error(`Concept inconnu : ${concept}`);
      }
      return [...individuals.values()]
        .filter((individual) => query.every((concept) => hasType(individual.id, concept)))
        .map((individual) => ({ ...individual, types: getTypes(individual.id) }));
    }
    function isSubsumedBy(child, parent) {
      if (!classes.has(child) || !classes.has(parent)) return false;
      const visited = new Set();
      const pending = [child];
      while (pending.length) {
        const current = pending.pop();
        if (current === parent) return true;
        if (visited.has(current)) continue;
        visited.add(current);
        pending.push(...(subclassMap.get(current) || []));
      }
      return false;
    }
    function checkConsistency() {
      const issues = [];
      for (const individual of individuals.values()) {
        const individualTypes = types.get(individual.id) || new Set();
        for (const group of ontology.disjointClasses || []) {
          const conflict = group.filter((classId) => individualTypes.has(classId));
          if (conflict.length > 1) issues.push({
            kind: 'disjointness',
            individual: individual.id,
            message: `${individual.label} est dans des classes disjointes : ${conflict.join(', ')}.`,
            classes: conflict
          });
        }
      }
      for (const restriction of ontology.restrictions || []) {
        for (const individual of individuals.values()) {
          if (!hasType(individual.id, restriction.class)) continue;
          const assertions = restriction.datatype
            ? valuesFor(dataValues, individual.id, restriction.property)
            : valuesFor(relations, individual.id, restriction.property);
          const values = restriction.filler
            ? [...assertions].filter((value) => hasType(value, restriction.filler))
            : [...assertions];
          if (restriction.kind === 'exactly' && values.length !== restriction.cardinality) {
            issues.push({
              kind: 'cardinality',
              individual: individual.id,
              message: `${individual.label} doit avoir exactement ${restriction.cardinality} valeur pour ${restriction.property}, ${values.length} trouvée(s).`
            });
          }
        }
      }
      for (const property of [...objectProperties.values(), ...dataProperties.values()].filter((item) => item.functional)) {
        for (const individual of individuals.values()) {
          const values = valuesFor(objectProperties.has(property.id) ? relations : dataValues, individual.id, property.id);
          if (values.size > 1) issues.push({
            kind: 'functionality',
            individual: individual.id,
            message: `${individual.label} a plusieurs valeurs pour la propriété fonctionnelle ${property.id}.`
          });
        }
      }
      return { consistent: issues.length === 0, issues };
    }

    return {
      classify: () => ontology.classes.map((item) => ({
        id: item.id,
        label: item.label,
        parents: item.parents || [],
        superclasses: ontology.classes.filter((candidate) => candidate.id !== item.id && isSubsumedBy(item.id, candidate.id)).map((candidate) => candidate.id)
      })),
      getTypes,
      getRelations: (individual, property) => [...valuesFor(relations, individual, property)],
      getIndividual: (individual) => individuals.get(individual) || null,
      instances,
      isSubsumedBy,
      checkConsistency,
      query: instances
    };
  }

  function incoherentVariant(ontology) {
    const test = ontology.incoherentTest;
    if (!test) throw new Error('Aucun individu de test incohérent dans cette ontologie.');
    return {
      ...ontology,
      individuals: [...ontology.individuals, { id: test.id, label: test.label, kind: 'Produit' }],
      typeAssertions: [...ontology.typeAssertions, ...test.types.map((type) => ({ subject: test.id, type }))],
      dataAssertions: [
        ...ontology.dataAssertions,
        { subject: test.id, property: 'aPrix', value: '1000', datatype: 'xsd:decimal' },
        { subject: test.id, property: 'aStock', value: '1', datatype: 'xsd:integer' },
        { subject: test.id, property: 'aNote', value: '5', datatype: 'xsd:decimal' }
      ],
      objectAssertions: [
        ...ontology.objectAssertions,
        { subject: test.id, property: 'aMarque', object: ontology.individuals.find((item) => item.kind === 'Marque').id },
        { subject: test.id, property: 'appartientASousCategorie', object: ontology.individuals.find((item) => item.kind === 'SousCategorie').id }
      ]
    };
  }

  return { createReasoner, incoherentVariant };
}));
