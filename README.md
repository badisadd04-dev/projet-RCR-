# NOVA — catalogue e-commerce et raisonnement

Projet universitaire de groupe (4 étudiants, 3 à 4 semaines) pour le module
**Représentation des connaissances**. Le sujet porte sur la logique de
description appliquée à un catalogue de produits électroniques et
informatiques.

## Lancer le démonstrateur

Python n’est pas requis. Le site et son raisonneur fonctionnent dans le
navigateur; un petit serveur statique local en Node.js sert les fichiers JSON,
Turtle et HTML.

1. Ouvrir le dossier `projetRCR` dans VS Code.
2. Exécuter **Terminal → Run Task… → `NOVA: Lancer le site`**.
3. Ouvrir <http://127.0.0.1:8080/>.

Pour le lancer depuis PowerShell, ouvrir un terminal dans le dossier du projet,
puis exécuter :

```powershell
node js\serve.js
```

Laisser le terminal ouvert pendant l’utilisation du site; `Ctrl+C` arrête le
serveur.

La boutique est sur `index.html`; la page d’ontologie est sur
`ontologie.html`. Si le port 8080 est déjà utilisé, réutiliser le serveur
existant ou lancer ` $env:PORT=8081; node js\serve.js ` dans PowerShell puis
ouvrir le port 8081.

## Générer, illustrer et tester

La source de génération des données est `js/generate-catalog.js`. Elle crée
les 105 références produit (15 dans chacune des 7 sous-catégories), génère un
SVG original pour chaque référence et régénère immédiatement les exports OWL :

```powershell
node js\generate-catalog.js
```

Pour régénérer seulement l’ontologie après une modification manuelle des
données, utiliser `node js\generate-ontology.js`.

Le navigateur affiche 24 produits à la fois, puis les suivants avec
**Charger plus**. Les images sont chargées paresseusement. Les PC sans photo
locale utilisent des illustrations vectorielles originales NOVA, signalées
comme illustratives dans la boutique; elles ne représentent pas le modèle exact.
Le même principe s’applique à tout le catalogue : chaque produit dispose de son
propre SVG original généré localement, sans photographie réelle ni image externe.

Lancer les tests de données et du raisonneur :

```powershell
node --test js\inference.test.js js\catalog.test.js
```

Les mêmes opérations sont disponibles depuis **Run Task…**.

## Structure et rôle des fichiers

```text
projetRCR/
├── README.md
├── index.html                         Boutique NOVA
├── ontologie.html                     Démonstrateur d’ontologie
├── styles.css                         Styles partagés, responsive
├── js/
│   ├── script.js                      Catalogue, filtres et panier
│   ├── inference.js                   Classification et explications DL
│   ├── ontology-ui.js                 Interface de raisonnement
│   ├── generate-catalog.js            Génération des 105 produits et de l’OWL
│   ├── generate-ontology.js           Génération des exports depuis le JSON
│   ├── inference.test.js              Tests automatisés du raisonneur
│   ├── catalog.test.js                Tests du catalogue et des références
│   └── serve.js                       Serveur statique sans dépendances
├── data/
│   └── products.json                  Produits, promotions, marques,
│                                      catégories et clients
├── ontologie/
│   ├── nova.ttl                       Ontologie OWL 2 / Turtle
│   ├── nova-test-incoherent.ttl       Variante incohérente pour Protégé
│   ├── ontology.json                  Axiomes et ABox pour le navigateur
│   ├── ontology-test-incoherent.json  Données du test dans l’interface
│   ├── axiomes-DL.md                  Axiomes et expressivité
│   └── requetes.md                    Requêtes DL/SPARQL et résultats
├── assets/
    └── illustrations/                 Illustrations SVG générées par produit
```

## Modèle de données

`data/products.json` est la source de vérité. Les produits référencent leurs
marques, catégories principales et sous-catégories par identifiants. Les
promotions de marque et de catégorie sont appliquées par règles, pas par liens
répétés dans chaque produit. Le générateur produit ensuite l’ABox en Turtle et
en JSON.

Le catalogue actuel comporte 105 produits, 10 marques, 5 catégories
principales et 7 sous-catégories, avec exactement trois marques et 15 produits
par sous-catégorie. Les illustrations ne sont pas des photographies et ne prétendent
pas représenter exactement les modèles commerciaux.

## Limites du raisonneur web

`js/inference.js` implémente pédagogiquement la hiérarchie nommée, les
équivalences listées, les règles de promotions, les disjonctions et les
cardinalités modélisées. Ce n’est pas un raisonneur OWL 2 DL complet. Utiliser
Protégé avec HermiT pour vérifier le fichier Turtle complet; la procédure est
décrite à la fin de `docs/tests.md`.
