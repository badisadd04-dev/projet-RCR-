# Axiomes DL

## Hiérarchie des concepts

- `PCPortable ⊑ Informatique ⊑ Produit`
- `PCDeBureau ⊑ Informatique`
- `Smartphone ⊑ Mobile ⊑ Produit`
- `Tablette ⊑ Mobile`
- `Ecouteur ⊑ Audio`
- `Console ⊑ Gaming`
- `Televiseur ⊑ TVImage`
- `VenteFlash ⊑ ReductionPourcentage ⊑ Promotion`
- `ReductionCategorie ⊑ ReductionPourcentage`
- `ReductionMarque ⊑ ReductionPourcentage`
- `ClientStandard ⊑ Client`
- `ClientEtudiant ⊑ Client`
- `ClientPremium ⊑ Client`

## Propriétés et contraintes

- `Produit ⊑ ∃aMarque.Marque ⊓ ∃appartientASousCategorie.SousCategorie`
- `Produit ⊑ (≤ 1 aMarque.Marque) ⊓ (≤ 1 appartientASousCategorie.SousCategorie)`
- `Produit ⊑ (= 1 aMarque.Marque) ⊓ (= 1 appartientASousCategorie.SousCategorie)`
- `sousCategorieDe : SousCategorie → CategoriePrincipale`
- `beneficieDe ≡ beneficieAu⁻`
- `cibleProduit ≡ beneficieAu⁻`
- `achete ≡ achetePar⁻`
- `Client ⊑ ∀achete.Produit`
- `Promotion ⊑ ∀cible.(Produit ⊔ Categorie ⊔ Marque ⊔ Client)`
- `aMarque : Produit → Marque`
- `appartientASousCategorie : Produit → SousCategorie`
- `aPrix : Produit → xsd:decimal`
- `aStock : Produit → xsd:integer`
- `aNote : Produit → xsd:decimal`

## Disjonctions

- `Informatique ⊓ Mobile ⊑ ⊥`
- `Informatique ⊓ Audio ⊑ ⊥`
- `Informatique ⊓ Gaming ⊑ ⊥`
- `Informatique ⊓ TVImage ⊑ ⊥`
- `Mobile ⊓ Audio ⊑ ⊥`
- `Mobile ⊓ Gaming ⊑ ⊥`
- `Mobile ⊓ TVImage ⊑ ⊥`
- `Audio ⊓ Gaming ⊑ ⊥`
- `Audio ⊓ TVImage ⊑ ⊥`
- `Gaming ⊓ TVImage ⊑ ⊥`
- `Smartphone ⊑ ¬Console`
- `ClientStandard ⊓ ClientEtudiant ⊑ ⊥`
- `ClientEtudiant ⊓ ClientPremium ⊑ ⊥`
- `ClientStandard ⊓ ClientPremium ⊑ ⊥`

## Concepts définis

- `ProduitEnPromotion ≡ Produit ⊓ ∃beneficieDe.Promotion`
- `ProduitApple ≡ Produit ⊓ ∃aMarque.{brand-apple}`
- `ProduitAbordable ≡ Produit ⊓ ∃aPrix.(≤ 20000)`
- `ProduitStockFaible ≡ Produit ⊓ ∃aStock.(≤ 3)`
- `ProduitTresNote ≡ Produit ⊓ ∃aNote.(≥ 4.8)`
- `ProduitAudioEnPromotion ≡ Audio ⊓ ProduitEnPromotion`
- `ClientAcheteurApple ≡ Client ⊓ ∃achete.ProduitApple`
- `OffreEtudiante ≡ Promotion ⊓ ∃cible.ClientEtudiant`
