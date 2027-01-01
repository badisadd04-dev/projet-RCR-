# Requêtes de démonstration

Préfixes des exemples SPARQL :

```sparql
PREFIX : <https://nova.example/ontology#>
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
```

Les résultats attendus correspondent à `data/products.json` et à
`ontology.json` au moment de génération. Pour les requêtes utilisant des
concepts définis ou des chaînes de propriétés, activer le raisonneur HermiT
dans Protégé avant d’interroger le graphe. Le démonstrateur web utilise le
raisonneur JavaScript fourni.

| # | Requête en DL | Requête SPARQL | Résultat attendu |
|---|---|---|---|
| 1 | `PCPortable` | `SELECT ?p ?nom WHERE { ?p a :PCPortable ; rdfs:label ?nom }` | 15 PC portables. |
| 2 | `Smartphone` | `SELECT ?p ?nom WHERE { ?p a :Smartphone ; rdfs:label ?nom }` | 15 smartphones. |
| 3 | `ProduitApple` | `SELECT ?p ?nom WHERE { ?p a :ProduitApple ; rdfs:label ?nom }` | Tous les produits dont la marque est Apple. |
| 4 | `ProduitAbordable` | `SELECT ?p ?prix WHERE { ?p a :ProduitAbordable ; :aPrix ?prix }` | Tous les produits à 20 000 DA ou moins. |
| 5 | `ProduitStockFaible` | `SELECT ?p ?stock WHERE { ?p a :ProduitStockFaible ; :aStock ?stock }` | Tous les produits dont le stock est ≤ 3. |
| 6 | `ProduitTresNote` | `SELECT ?p ?note WHERE { ?p a :ProduitTresNote ; :aNote ?note }` | Tous les produits notés au moins 4,8. |
| 7 | `ProduitEnPromotion` | `SELECT ?p WHERE { ?p a :ProduitEnPromotion }` | Tous les produits bénéficiant d’une remise inférée ou directe. |
| 8 | `Audio ⊓ ProduitEnPromotion` | `SELECT ?p WHERE { ?p a :ProduitAudioEnPromotion }` | Produits audio bénéficiant d’au moins une promotion. |
| 9 | `ClientAcheteurApple` | `SELECT ?c ?nom WHERE { ?c a :ClientAcheteurApple ; rdfs:label ?nom }` | Karim Bensaïd (1 client). |
| 10 | `OffreEtudiante` | `SELECT ?offre ?nom WHERE { ?offre a :OffreEtudiante ; rdfs:label ?nom }` | Tarif étudiant (1 offre). |
| 11 | `Produit ⊓ ∃aMarque.{Samsung} ⊓ ∃beneficieDe.{samsung-brand-discount}` | `SELECT ?p WHERE { ?p :aMarque :brand-samsung ; :beneficieDe :samsung-brand-discount }` | Les 20 produits Samsung; la relation de bénéfice est inférée. |
| 12 | `Produit ⊓ ∃appartientASousCategorie.(∃sousCategorieDe.{cat-mobiles}) ⊓ ∃beneficieDe.{mobile-category-discount}` | `SELECT ?p WHERE { ?p :appartientASousCategorie ?s . ?s :sousCategorieDe :cat-mobiles . ?p :beneficieDe :mobile-category-discount }` | 30 produits de la catégorie Mobiles; bénéfice inféré par chaîne de rôles. |
| 13 | `ProduitEnPromotion ⊓ ProduitAbordable` | `SELECT ?p WHERE { ?p a :ProduitEnPromotion, :ProduitAbordable }` | 22 produits réunissant les deux critères. |
| 14 | `ClientPremium` | `SELECT ?c ?nom WHERE { ?c a :ClientPremium ; rdfs:label ?nom }` | 2 clients Premium. |

## Utilisation dans le site

Sur la page **Ontologie & raisonnement**, choisir un concept ou plusieurs
concepts (conjonction), puis demander les instances. Une instance affiche les
types retenus et leur justification. Le bouton de cohérence ajoute
`test-smartphone-console`, typé à la fois `Smartphone` et `Console`; le
raisonneur doit signaler les disjonctions violées.
