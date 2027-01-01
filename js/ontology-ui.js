const ontologyStats = document.querySelector('#ontologyStats');
const conceptTree = document.querySelector('#conceptTree');
const axiomList = document.querySelector('#axiomList');
const conceptQuery = document.querySelector('#conceptQuery');
const queryResults = document.querySelector('#queryResults');
const inferenceRows = document.querySelector('#inferenceRows');
const inferenceCount = document.querySelector('#inferenceCount');
const consistencyResult = document.querySelector('#consistencyResult');
const ontologyToast = document.querySelector('#ontologyToast');

let baseOntology;
let activeReasoner;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function showOntologyToast(message) {
  ontologyToast.textContent = message;
  ontologyToast.classList.add('visible');
  window.setTimeout(() => ontologyToast.classList.remove('visible'), 2600);
}

function renderStats(ontology) {
  const counts = [
    `${ontology.classes.length} concepts`,
    `${ontology.equivalentClasses.length} concepts définis`,
    `${ontology.individuals.filter((item) => item.kind === 'Produit').length} produits`,
    `${ontology.individuals.filter((item) => item.kind === 'Client').length} clients`,
    `${ontology.individuals.filter((item) => item.kind === 'Promotion').length} promotions`
  ];
  ontologyStats.innerHTML = counts.map((label) => `<span class="ontology-stat">${escapeHtml(label)}</span>`).join('');
}

function renderTreeNode(concept, childrenByParent, path = new Set()) {
  if (path.has(concept.id)) return '';
  const nextPath = new Set(path);
  nextPath.add(concept.id);
  const children = (childrenByParent.get(concept.id) || [])
    .map((child) => renderTreeNode(child, childrenByParent, nextPath))
    .join('');
  const button = `<button type="button" class="tree-node" data-concept="${escapeHtml(concept.id)}"><span class="tree-toggle">${children ? '⌄' : '·'}</span><strong>${escapeHtml(concept.label)}</strong><code>${escapeHtml(concept.id)}</code></button>`;
  return `<li>${children ? `<details ${concept.id === 'Thing' ? 'open' : ''}><summary>${button}</summary><ul class="tree-children">${children}</ul></details>` : button}</li>`;
}

function renderConceptTree(ontology) {
  const childrenByParent = new Map();
  for (const concept of ontology.classes) {
    for (const parent of concept.parents || []) {
      if (!childrenByParent.has(parent)) childrenByParent.set(parent, []);
      childrenByParent.get(parent).push(concept);
    }
  }
  const roots = ontology.classes.filter((concept) => !(concept.parents || []).length);
  conceptTree.innerHTML = `<ul>${roots.map((concept) => renderTreeNode(concept, childrenByParent)).join('')}</ul>`;
}

function renderAxioms(ontology) {
  axiomList.innerHTML = ontology.axioms.map((axiom) => `
    <article class="axiom-card">
      <code>${escapeHtml(axiom.dl)}</code>
      <pre>${escapeHtml(axiom.turtle)}</pre>
    </article>
  `).join('');
}

function getTypeExplanation(types) {
  const derived = types.filter((type) => type.kind !== 'asserted');
  const explanationTypes = derived.length ? derived : types;
  return explanationTypes.map((type) => `<li><code>${escapeHtml(type.id)}</code> — ${escapeHtml(type.justification)}</li>`).join('');
}

function renderQueryResults(concepts) {
  if (!concepts.length) {
    queryResults.innerHTML = '<p class="empty-state">Sélectionnez un ou plusieurs concepts pour lancer une requête.</p>';
    return;
  }
  const instances = activeReasoner.instances(concepts);
  if (!instances.length) {
    queryResults.innerHTML = `<p class="empty-state">Aucune instance trouvée pour ${concepts.map(escapeHtml).join(' ⊓ ')}.</p>`;
    return;
  }
  queryResults.innerHTML = `
    <p class="query-summary">${instances.length} instance${instances.length === 1 ? '' : 's'} pour <strong>${concepts.map(escapeHtml).join(' ⊓ ')}</strong></p>
    ${instances.map((instance) => `
      <article class="instance-card">
        <div class="instance-heading"><strong>${escapeHtml(instance.label)}</strong><code class="instance-id">${escapeHtml(instance.id)}</code></div>
        <div class="instance-types">${instance.types.map((type) => `<span class="instance-type" title="${escapeHtml(type.justification)}">${escapeHtml(type.id)}</span>`).join('')}</div>
        <details class="instance-why"><summary>Voir les justifications</summary><ul>${getTypeExplanation(instance.types)}</ul></details>
      </article>
    `).join('')}
  `;
}

function renderInferences(ontology, reasoner) {
  const rows = [];
  for (const definition of ontology.equivalentClasses) {
    for (const individual of reasoner.instances(definition.id)) {
      const inferredType = individual.types.find((type) => type.id === definition.id);
      if (!inferredType) continue;
      rows.push(`<tr><td>${escapeHtml(individual.label)} <code>(${escapeHtml(individual.id)})</code></td><td>${escapeHtml(definition.id)}</td><td>${escapeHtml(inferredType.justification)}</td></tr>`);
    }
  }
  inferenceRows.innerHTML = rows.join('');
  inferenceCount.textContent = `${rows.length} assertions de concepts définis`;
}

function updateConsistency(reasoner, testMode) {
  const result = reasoner.checkConsistency();
  consistencyResult.classList.toggle('error', !result.consistent);
  if (result.consistent) {
    consistencyResult.textContent = testMode ? 'Résultat inattendu : l’ontologie de test est cohérente.' : 'Ontologie cohérente : aucune violation détectée.';
    return result;
  }
  consistencyResult.innerHTML = `Ontologie <strong>incohérente</strong> — ${result.issues.length} conflit(s).<ul class="consistency-issues">${result.issues.map((issue) => `<li>${escapeHtml(issue.message)}</li>`).join('')}</ul>`;
  return result;
}

function refreshOntologyView() {
  const selected = [...conceptQuery.selectedOptions].map((option) => option.value);
  renderQueryResults(selected);
  renderInferences(baseOntology, activeReasoner);
}

function bindOntologyControls() {
  document.querySelector('#runQueryButton').addEventListener('click', () => {
    renderQueryResults([...conceptQuery.selectedOptions].map((option) => option.value));
  });
  conceptQuery.addEventListener('dblclick', () => {
    renderQueryResults([...conceptQuery.selectedOptions].map((option) => option.value));
  });
  conceptTree.addEventListener('click', (event) => {
    const button = event.target.closest('[data-concept]');
    if (!button) return;
    const option = [...conceptQuery.options].find((item) => item.value === button.dataset.concept);
    if (option) option.selected = !option.selected;
    renderQueryResults([...conceptQuery.selectedOptions].map((item) => item.value));
  });
  document.querySelector('#checkConsistencyButton').addEventListener('click', async () => {
    try {
      const response = await fetch('ontologie/ontology-test-incoherent.json');
      if (!response.ok) throw new Error(`Impossible de charger le test incohérent (${response.status}).`);
      const incoherentOntology = await response.json();
      activeReasoner = window.NovaInference.createReasoner(incoherentOntology);
      updateConsistency(activeReasoner, true);
      refreshOntologyView();
    } catch (error) {
      console.error(error);
      showOntologyToast(error.message);
    }
  });
  document.querySelector('#resetConsistencyButton').addEventListener('click', () => {
    activeReasoner = window.NovaInference.createReasoner(baseOntology);
    updateConsistency(activeReasoner, false);
    refreshOntologyView();
  });
}

async function loadOntologyPage() {
  if (!window.NovaInference) throw new Error('Le module de raisonnement js/inference.js est absent.');
  const response = await fetch('ontologie/ontology.json');
  if (!response.ok) throw new Error(`Impossible de charger ontologie/ontology.json (${response.status}).`);
  baseOntology = await response.json();
  activeReasoner = window.NovaInference.createReasoner(baseOntology);
  renderStats(baseOntology);
  renderConceptTree(baseOntology);
  renderAxioms(baseOntology);
  conceptQuery.innerHTML = baseOntology.classes
    .filter((concept) => concept.id !== 'Thing')
    .map((concept) => `<option value="${escapeHtml(concept.id)}">${escapeHtml(concept.label)} (${escapeHtml(concept.id)})</option>`)
    .join('');
  bindOntologyControls();
  updateConsistency(activeReasoner, false);
  renderInferences(baseOntology, activeReasoner);
  renderQueryResults([]);
}

loadOntologyPage().catch((error) => {
  console.error(error);
  consistencyResult.classList.add('error');
  consistencyResult.textContent = `Erreur de chargement : ${error.message}`;
  showOntologyToast('Impossible de charger l’ontologie.');
});
