# Axiomes de l’ontologie NOVA

L’ontologie décrit un catalogue de vente électronique. `TBox` = vocabulaire et
contraintes; `ABox` = individus et assertions générés depuis
[`../data/products.json`](../data/products.json). Les identifiants des individus
sont les `id` du JSON.

## Hiérarchie des concepts

| Axiome DL | Interprétation |
|---|---|
| `PCPortable ⊑ Informatique ⊑ Produit` | Tout PC portable est un produit informatique. |
| `PCDeBureau ⊑ Informatique` | Les PC de bureau sont des produits informatiques. |
| `Smartphone ⊑ Mobile ⊑ Produit`, `Tablette ⊑ Mobile` | Les smartphones et tablettes sont des produits mobiles. |
| `Ecouteur ⊑ Audio` | Les écouteurs sont des produits audio. |
| `Console ⊑ Gaming` | Les consoles sont des produits gaming. |
| `Televiseur ⊑ TVImage` | Les téléviseurs sont des produits TV et image. |
| `VenteFlash ⊑ ReductionPourcentage ⊑ Promotion` | Une vente flash est une réduction en pourcentage, donc une promotion. |
| `ReductionCategorie ⊑ ReductionPourcentage`, `ReductionMarque ⊑ ReductionPourcentage` | Les offres ciblant une catégorie ou une marque sont des réductions. |
| `ClientStandard ⊑ Client`, `ClientEtudiant ⊑ Client`, `ClientPremium ⊑ Client` | Les profils spécialisés sont des clients. |

## Propriétés et contraintes

| Axiome DL | Interprétation |
|---|---|
| `Produit ⊑ ∃aMarque.Marque ⊓ ∃appartientASousCategorie.SousCategorie` | Chaque produit a une marque et une sous-catégorie. |
| `Produit ⊑ (≤ 1 aMarque.Marque) ⊓ (≤ 1 appartientASousCategorie.SousCategorie)` | Un produit a au plus une marque et une sous-catégorie. |
| `Produit ⊑ (= 1 aMarque.Marque) ⊓ (= 1 appartientASousCategorie.SousCategorie)` | Les deux relations sont exactement cardinales 1. Elles sont aussi fonctionnelles dans OWL. |
| `sousCategorieDe : SousCategorie → CategoriePrincipale` | Une relation de parent relie une sous-catégorie à sa catégorie principale. |
| `beneficieDe ≡ beneficieAu⁻` | `beneficieAu` est l’inverse de `beneficieDe`. |
| `cibleProduit ≡ beneficieAu⁻` | `cibleProduit` est l’inverse de `beneficieAu` ; ses assertions produisent donc directement les bénéfices des produits ciblés. |
| `achete ≡ achetePar⁻` | `achetePar` est l’inverse de `achete`. |
| `Client ⊑ ∀achete.Produit` | Tout achat relié à un client pointe vers un produit. |
| `Promotion ⊑ ∀cible.(Produit ⊔ Categorie ⊔ Marque ⊔ Client)` | Une cible d’offre est un produit, une catégorie, une marque ou un client. |
| `aMarque : Produit → Marque`, `appartientASousCategorie : Produit → SousCategorie` | Domaine et portée des rôles produit. |
| `aPrix : Produit → xsd:decimal`, `aStock : Produit → xsd:integer`, `aNote : Produit → xsd:decimal` | Domaines et types des propriétés de données. Chaque propriété est fonctionnelle. |

## Disjonctions

| Axiome DL | Interprétation |
|---|---|
| `Informatique ⊓ Mobile ⊑ ⊥` | Un même produit ne peut pas être simultanément informatique et mobile dans cette classification exclusive. |
| `Informatique ⊓ Audio ⊑ ⊥`, `Informatique ⊓ Gaming ⊑ ⊥`, `Audio ⊓ Gaming ⊑ ⊥` | Les catégories principales de produits sont mutuellement disjointes, notamment TV et image. |
| `Smartphone ⊑ ¬Console` | Un smartphone ne peut pas être une console. |
| `ClientStandard ⊓ ClientEtudiant ⊑ ⊥`, `ClientEtudiant ⊓ ClientPremium ⊑ ⊥`, `ClientStandard ⊓ ClientPremium ⊑ ⊥` | Les profils de client sont disjoints. |

## Concepts définis (équivalences)

Les huit concepts ci-dessous sont définis par équivalence, et non uniquement
comme des sous-classes. Le raisonneur peut donc classifier dans les deux sens.

| Concept défini | Équivalence DL | Lecture |
|---|---|---|
| `ProduitEnPromotion` | `≡ Produit ⊓ ∃beneficieDe.Promotion` | Produit avec au moins une promotion applicable. |
| `ProduitApple` | `≡ Produit ⊓ ∃aMarque.{brand-apple}` | Produit dont la marque est l’individu Apple (nominal `{}`). |
| `ProduitAbordable` | `≡ Produit ⊓ ∃aPrix.(≤ 20000)` | Produit vendu au plus 20 000 DA. |
| `ProduitStockFaible` | `≡ Produit ⊓ ∃aStock.(≤ 3)` | Produit dont le stock est au plus 3. |
| `ProduitTresNote` | `≡ Produit ⊓ ∃aNote.(≥ 4.8)` | Produit noté au moins 4,8/5. |
| `ProduitAudioEnPromotion` | `≡ Audio ⊓ ProduitEnPromotion` | Produit audio auquel une promotion s’applique. |
| `ClientAcheteurApple` | `≡ Client ⊓ ∃achete.ProduitApple` | Client ayant acheté au moins un produit Apple. |
| `OffreEtudiante` | `≡ Promotion ⊓ ∃cible.ClientEtudiant` | Offre qui cible l’audience des étudiants. |

## Règles d’inférence des promotions générales

Pour les promotions qui ciblent directement des produits, `cibleProduit` est
déclaré inverse de `beneficieAu`. Comme `beneficieAu` est inverse de
`beneficieDe`, toute assertion `Promotion cibleProduit Produit` implique
`Produit beneficieDe Promotion` et donc l’appartenance au concept
`ProduitEnPromotion`. Les assertions explicites du pack `pc-souris-pack` sont
également conservées pour garantir le même résultat dans les outils qui ne
calculent pas toutes les inférences d’inverses OWL.

Les produits ne contiennent aucun lien manuel vers une remise de catégorie ou de
marque. Dans Turtle, les chaînes de rôles suivantes permettent l’inférence :

```text
appartientASousCategorie o sousCategorieDe o inverse(cibleCategorie) ⊑ beneficieDe
appartientASousCategorie o inverse(cibleCategorie) ⊑ beneficieDe
aMarque o inverse(cibleMarque) ⊑ beneficieDe
```

Le moteur navigateur applique les mêmes règles à l’ABox. Les promotions
`percentage`, `flash_sale` et `bundle` restent ciblées explicitement. Les prix
de vente utilisent uniquement la meilleure remise produit; `NOVA10` est une
réduction distincte appliquée ensuite au sous-total du panier.

## Expressivité

La modélisation utilise le fragment **SROIQ(D)** d’OWL 2 DL (approximativement
`ALCHIQO(D)` avec rôles complexes) :

- **ALC** : classes, négation, intersection, union, restrictions existentielles
  et universelles;
- **S** : hiérarchie et rôle transitif `sousCategorieDe`;
- **H** : hiérarchie de rôles et inclusion des rôles cibles dans `cible`;
- **I** : rôles inverses (`beneficieDe`/`beneficieAu`, `achete`/`achetePar`) et
  inverses dans les chaînes de propriétés;
- **F** : rôles/propriétés fonctionnels;
- **Q** : cardinalités qualifiées exactes sur les relations d’un produit;
- **O** : nominal `{brand-apple}` dans `ProduitApple`;
- **(D)** : types de données XML Schema et restrictions numériques sur prix,
  stock et note.

Les chaînes de propriétés `owl:propertyChainAxiom` portent le raisonnement
catégorie/marque jusqu’aux produits concernés. Protégé avec HermiT est utilisé
pour classifier cette ontologie OWL; le raisonneur JavaScript est une
implémentation pédagogique du sous-ensemble décrit dans
[`ontology.json`](./ontology.json), pas un moteur OWL 2 complet.

\begin{figure}[H]
\centering
\resizebox{\textwidth}{!}{
\begin{tikzpicture}[
    level distance=1.5cm,
    sibling distance=3.1cm,
    every node/.style={
        draw,
        rounded corners=4pt,
        align=center,
        minimum width=2.5cm,
        minimum height=0.8cm,
        font=\small
    },
    root/.style={fill=bluebox,very thick},
    category/.style={fill=greenbox},
    subcategory/.style={fill=graybox},
    edge from parent/.style={draw,thick,-{Stealth}}
]
\node[root] {Produit}
child {node[category] {Informatique}
    child {node[subcategory] {PCPortable}
    
    }
    child {node[subcategory] {PCDeBureau}}
}
child {node[category] {Mobile}
    child {node[subcategory] {Smartphone}}
    child {node[subcategory] {Tablette}}
}
child {node[category] {Audio}
    child {node[subcategory] {Ecouteur}}
}
child {node[category] {Gaming}
    child {node[subcategory] {Console}}
}
child {node[category] {TVImage}
    child {node[subcategory] {Televiseur}}
};
\end{tikzpicture}
}
\caption{Hiérarchie des classes de produits de l'ontologie NOVA}
\end{figure}