const productGrid = document.querySelector('#productGrid');
const searchInput = document.querySelector('#searchInput');
const sortSelect = document.querySelector('#sortSelect');
const resultCount = document.querySelector('#resultCount');
const activeFilter = document.querySelector('#activeFilter');
const emptyState = document.querySelector('#emptyState');
const cartCount = document.querySelector('#cartCount');
const toast = document.querySelector('#toast');
const offersGrid = document.querySelector('#offersGrid');
const brandFilter = document.querySelector('#brandFilter');
const subcategoryFilter = document.querySelector('#subcategoryFilter');
const minPriceFilter = document.querySelector('#minPriceFilter');
const maxPriceFilter = document.querySelector('#maxPriceFilter');
const promoFilter = document.querySelector('#promoFilter');
const affordableFilter = document.querySelector('#affordableFilter');
const cartDialog = document.querySelector('#cartDialog');
const cartItems = document.querySelector('#cartItems');
const productDialog = document.querySelector('#productDialog');
const productDetailContent = document.querySelector('#productDetailContent');
const loadMoreButton = document.querySelector('#loadMoreProducts');

let products = [];
let promotions = [];
let brands = [];
let categories = [];
let customers = [];
let reasoner;
let definedConceptIds = new Set();
let customerProfile = 'visitor';
let selectedCategory = 'Tous';
let toastTimeout;
let appliedCoupon = '';
let displayedProductCount = 24;
let lastProductDialogTrigger = null;
let activeDetailProductId = null;
const productsPerPage = 24;
const cart = new Map();
const favorites = new Set();
const formatPrice = (price) => `${new Intl.NumberFormat('fr-FR').format(Math.round(price))} DA`;

function isPromotionActive(promotion) {
  const now = Date.now();
  return (!promotion.startsAt || new Date(promotion.startsAt).getTime() <= now)
    && (!promotion.endsAt || new Date(promotion.endsAt).getTime() >= now);
}

function productPromotions(product) {
  const assigned = new Set(product.promotions || []);
  return promotions.filter((promotion) => {
    if (!isPromotionActive(promotion) || !['percentage', 'flash_sale', 'brand_discount', 'category_discount'].includes(promotion.type)) return false;

    if (promotion.type === 'category_discount') {
      return promotion.categories?.includes(product.categoryId) || false;
    }
    if (promotion.type === 'brand_discount') {
      return promotion.brands?.includes(product.brandId) || false;
    }

    return assigned.has(promotion.id);
  });
}

function promotionAppliesToProduct(promotion, product) {
  const hasScope = Boolean(promotion.products?.length || promotion.categories?.length || promotion.brands?.length);
  return !hasScope
    || Boolean(promotion.products?.includes(product.id))
    || Boolean(promotion.categories?.includes(product.categoryId))
    || Boolean(promotion.brands?.includes(product.brandId));
}

function getBestDiscount(product, profile = customerProfile) {
  const discounts = productPromotions(product);
  const customerType = profile === 'student' ? 'etudiant' : profile;
  const customerDiscount = promotions.find((promotion) =>
    promotion.type === 'customer_discount'
    && promotion.customerType === customerType
    && isPromotionActive(promotion)
    && promotionAppliesToProduct(promotion, product));
  if (customerDiscount) discounts.push(customerDiscount);
  return discounts
    .filter((promotion) => Number.isFinite(promotion.value) && promotion.value > 0 && promotion.value < 100)
    .sort((a, b) => b.value - a.value)[0] || null;
}

function currentPrice(product, profile = customerProfile) {
  const discount = getBestDiscount(product, profile);
  return discount ? Math.round(product.price * (1 - discount.value / 100)) : product.price;
}

function isOnPromotion(product) {
  return hasInferredConcept(product, 'ProduitEnPromotion');
}

function hasInferredConcept(product, conceptId) {
  return Boolean(reasoner?.getTypes(product.id).some((type) => type.id === conceptId));
}

function initializeFilters() {
  const brands = [...new Set(products.map((product) => product.brand))].sort((a, b) => a.localeCompare(b, 'fr'));
  const subcategories = [...new Set(products.map((product) => product.subcategory))].sort((a, b) => a.localeCompare(b, 'fr'));
  brandFilter.innerHTML = '<option value="">Toutes les marques</option>' + brands.map((brand) => `<option value="${brand}">${brand}</option>`).join('');
  subcategoryFilter.innerHTML = '<option value="">Toutes les sous-catégories</option>' + subcategories.map((subcategory) => `<option value="${subcategory}">${subcategory}</option>`).join('');
}

function getVisibleProducts() {
  const search = searchInput.value.trim().toLocaleLowerCase('fr');
  const minPrice = minPriceFilter.value === '' ? 0 : Number(minPriceFilter.value);
  const maxPrice = maxPriceFilter.value === '' ? Infinity : Number(maxPriceFilter.value);
  const visible = products.filter((product) => {
    const searchableText = `${product.name} ${product.brand} ${product.category} ${product.subcategory} ${Object.values(product.characteristics).join(' ')}`.toLocaleLowerCase('fr');
    return (selectedCategory === 'Tous' || product.category === selectedCategory)
      && (!search || searchableText.includes(search))
      && (!brandFilter.value || product.brand === brandFilter.value)
      && (!subcategoryFilter.value || product.subcategory === subcategoryFilter.value)
      && currentPrice(product) >= minPrice
      && currentPrice(product) <= maxPrice
      && (!promoFilter.checked || isOnPromotion(product))
      && (!affordableFilter.checked || hasInferredConcept(product, 'ProduitAbordable'));
  });

  switch (sortSelect.value) {
    case 'price-asc':
      visible.sort((a, b) => currentPrice(a) - currentPrice(b));
      break;
    case 'price-desc':
      visible.sort((a, b) => currentPrice(b) - currentPrice(a));
      break;
    case 'name':
      visible.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      break;
  }
  return visible;
}

function subcategoryIcon(subcategoryId) {
  const icons = {
    'sub-pc-portables': '▰', 'sub-pc-de-bureau': '▦', 'sub-smartphones': '▯',
    'sub-tablettes': '▱', 'sub-ecouteurs': '◖', 'sub-consoles': '◈', 'sub-televiseurs': '▭'
  };
  return icons[subcategoryId] || '✦';
}

function renderProducts(resetPage = false) {
  if (resetPage) displayedProductCount = productsPerPage;
  const visibleProducts = getVisibleProducts();
  const displayedProducts = visibleProducts.slice(0, displayedProductCount);
  productGrid.innerHTML = displayedProducts.map((product) => {
    const discount = getBestDiscount(product);
    const salePrice = currentPrice(product);
    const badge = discount ? (discount.type === 'flash_sale' ? 'VENTE FLASH' : `-${discount.value}%`) : null;
    const characteristics = Object.entries(product.characteristics).slice(0, 2).map(([label, value]) => `${label} : ${value}`).join(' · ');
    const productImage = product.imageUnavailable ? '' : `<img class="product-image" src="${product.image}" alt="${product.name}" loading="lazy" decoding="async" onerror="this.hidden=true;this.nextElementSibling.hidden=false" />`;
    const fallbackHidden = product.imageUnavailable ? '' : ' hidden';
    const inferredBadges = reasoner.getTypes(product.id)
      .filter((type) => definedConceptIds.has(type.id))
      .map((type) => `<span class="inference-badge" title="${type.justification.replace(/"/g, '&quot;')}">${type.id}</span>`)
      .join('');
    return `
      <article class="product-card" data-product-id="${product.id}">
        <div class="product-art">
          ${badge ? `<span class="product-badge ${discount.type === 'flash_sale' ? 'sale' : ''}">${badge}</span>` : ''}
          ${product.imageIndicative ? '<span class="illustrative-badge">Illustration NOVA</span>' : ''}
          <button class="product-open-button" type="button" aria-label="Voir la fiche de ${product.name}">
            ${productImage}
            <div class="product-fallback" aria-label="Photo indisponible"${fallbackHidden}>
              <span class="fallback-icon" aria-hidden="true">${subcategoryIcon(product.subcategoryId)}</span>
              <strong>${product.brand}</strong>
              <span>${product.name.replace(product.brand, '').trim()}</span>
            </div>
          </button>
          <button class="favorite-button" type="button" aria-label="${favorites.has(product.id) ? 'Retirer' : 'Ajouter'} ${product.name} ${favorites.has(product.id) ? 'des' : 'aux'} favoris" aria-pressed="${favorites.has(product.id)}">♡</button>
        </div>
        <div class="product-info">
          <div class="product-meta"><span class="product-brand">${product.brand}</span><span>${product.subcategory}</span></div>
          <h3 class="product-title"><button class="product-title-button" type="button" aria-label="Voir la fiche de ${product.name}">${product.name}</button></h3>
          <div class="product-specs">${characteristics}</div>
          <div class="product-meta stock-line"><span>Stock : ${product.stock}</span><span class="rating">★★★★★ <span>${Number(product.rating).toFixed(1)}</span></span></div>
          ${inferredBadges ? `<div class="inference-badges" aria-label="Concepts inférés">${inferredBadges}</div>` : ''}
          <div class="product-bottom">
            <div class="price">${formatPrice(salePrice)}${discount ? `<span class="old-price">${formatPrice(product.price)}</span>` : ''}</div>
            <button class="add-button" type="button" aria-label="Ajouter ${product.name} au panier" ${product.stock < 1 ? 'disabled' : ''}>+</button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  resultCount.textContent = `${visibleProducts.length} produit${visibleProducts.length === 1 ? '' : 's'}`;
  const activeFilters = [];
  if (selectedCategory !== 'Tous') activeFilters.push(selectedCategory);
  if (searchInput.value.trim()) activeFilters.push(`Recherche : ${searchInput.value.trim()}`);
  if (brandFilter.value) activeFilters.push(`Marque : ${brandFilter.value}`);
  if (subcategoryFilter.value) activeFilters.push(`Sous-catégorie : ${subcategoryFilter.value}`);
  if (minPriceFilter.value !== '') activeFilters.push(`Prix min. : ${formatPrice(Number(minPriceFilter.value))}`);
  if (maxPriceFilter.value !== '') activeFilters.push(`Prix max. : ${formatPrice(Number(maxPriceFilter.value))}`);
  if (promoFilter.checked) activeFilters.push('En promotion');
  if (affordableFilter.checked) activeFilters.push('Abordable (≤ 20 000 DA)');
  activeFilter.textContent = activeFilters.length ? activeFilters.join(' · ') : 'Tous les produits';
  emptyState.hidden = visibleProducts.length > 0;
  loadMoreButton.hidden = displayedProducts.length >= visibleProducts.length;
  loadMoreButton.textContent = `Charger plus (${visibleProducts.length - displayedProducts.length} restant${visibleProducts.length - displayedProducts.length > 1 ? 's' : ''})`;
  productGrid.hidden = visibleProducts.length === 0;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function readableCharacteristicLabel(label) {
  const knownLabels = {
    RAM: 'Mémoire vive (RAM)',
    Système: "Système d'exploitation",
    SmartTV: 'Smart TV',
    RéductionDeBruit: 'Réduction de bruit'
  };
  return knownLabels[label] || label.replace(/([a-zà-ÿ])([A-Z])/g, '$1 $2');
}

function profileLabel(profile = customerProfile) {
  return profile === 'student' ? 'étudiant' : profile === 'premium' ? 'Premium' : 'visiteur';
}

function formatDate(date) {
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? ''
    : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(parsedDate);
}

function promotionReason(product, promotion) {
  if (promotion.products?.includes(product.id) || product.promotions?.includes(promotion.id)) {
    return 'le produit est explicitement associé à cette promotion dans le catalogue';
  }
  if (promotion.categories?.includes(product.subcategoryId)) {
    return `le produit appartient à la sous-catégorie ${product.subcategory}, ciblée par la promotion`;
  }
  if (promotion.categories?.includes(product.categoryId)) {
    return `le produit appartient à la catégorie ${product.category}, ciblée par la promotion`;
  }
  if (promotion.brands?.includes(product.brandId)) {
    return `la marque ${product.brand} est ciblée par la promotion`;
  }
  if (promotion.customerType) {
    return `la promotion cible le profil ${profileLabel(promotion.customerType === 'etudiant' ? 'student' : promotion.customerType)}`;
  }
  return 'la relation est présente dans les faits du catalogue';
}

function conceptExplanation(product, type) {
  if (type.id === 'ProduitEnPromotion') {
    const benefits = reasoner.getRelations(product.id, 'beneficieDe')
      .map((promotionId) => promotions.find((promotion) => promotion.id === promotionId))
      .filter(Boolean)
      .map((promotion) => `beneficieDe → Promotion «${promotion.label}» car ${promotionReason(product, promotion)}`);
    return benefits.length ? benefits.join('. ') : type.justification;
  }
  if (type.id === 'ProduitApple') return `aMarque → ${product.brand}, car le produit est de marque ${product.brand}.`;
  if (type.id === 'ProduitAbordable') return `aPrix → ${formatPrice(product.price)} car le seuil NOVA est de 20 000 DA maximum.`;
  if (type.id === 'ProduitStockFaible') return `aStock → ${product.stock} car le seuil NOVA est de 3 unités ou moins.`;
  if (type.id === 'ProduitTresNote') return `aNote → ${Number(product.rating).toFixed(1)} car le seuil NOVA est de 4,8 ou plus.`;
  if (type.id === 'ProduitAudioEnPromotion') return `appartient à la sous-catégorie ${product.subcategory} et bénéficie d'une promotion.`;
  return type.justification;
}

function renderProductDetails(product) {
  const imageUnavailable = product.imageUnavailable === true || !product.image;
  const imageBadge = product.imageIndicative ? 'Illustration NOVA' : imageUnavailable ? 'Illustration' : '';
  const discount = getBestDiscount(product);
  const salePrice = currentPrice(product);
  const characteristics = Object.entries(product.characteristics || {});
  const inferredTypes = reasoner.getTypes(product.id)
    .filter((type) => definedConceptIds.has(type.id) && type.kind === 'definition');
  const suggestions = products
    .filter((item) => item.subcategoryId === product.subcategoryId && item.id !== product.id)
    .slice(0, 3);
  const profileName = profileLabel();

  productDetailContent.innerHTML = `
    <div class="product-detail-layout">
      <div class="product-detail-media">
        ${imageUnavailable ? '' : `<img class="product-detail-image" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" />`}
        <div class="product-detail-fallback"${imageUnavailable ? '' : ' hidden'}>
          <span class="fallback-icon" aria-hidden="true">${subcategoryIcon(product.subcategoryId)}</span>
          <strong>${escapeHtml(product.brand)}</strong>
          <span>${escapeHtml(product.name.replace(product.brand, '').trim())}</span>
        </div>
        ${imageBadge ? `<span class="product-detail-badge">${imageBadge}</span>` : ''}
      </div>
      <div class="product-detail-main">
        <p class="product-detail-brand">${escapeHtml(product.brand)}</p>
        <h2 id="productDialogTitle" tabindex="-1">${escapeHtml(product.name)}</h2>
        <p class="product-detail-category">${escapeHtml(product.category)} <span aria-hidden="true">›</span> ${escapeHtml(product.subcategory)}</p>
        <div class="product-detail-meta">
          <span class="rating" aria-label="Note ${Number(product.rating).toFixed(1)} sur 5">★★★★★ <span>${Number(product.rating).toFixed(1)} / 5</span></span>
          <span class="${product.stock <= 3 ? 'product-detail-stock low-stock' : 'product-detail-stock'}">Stock : ${product.stock}</span>
        </div>
        <section class="product-detail-section" aria-labelledby="productCharacteristicsTitle">
          <h3 id="productCharacteristicsTitle">Caractéristiques</h3>
          ${characteristics.length ? `
            <div class="product-characteristics-wrap">
              <table class="product-characteristics">
                <tbody>${characteristics.map(([label, value]) => `<tr><th scope="row">${escapeHtml(readableCharacteristicLabel(label))}</th><td>${escapeHtml(value)}</td></tr>`).join('')}</tbody>
              </table>
            </div>
          ` : '<p class="product-detail-empty">Aucune caractéristique renseignée.</p>'}
        </section>
        <section class="product-detail-section" aria-labelledby="productPriceTitle">
          <h3 id="productPriceTitle">Prix et promotion</h3>
          <div class="product-detail-price">
            <strong>${formatPrice(salePrice)}</strong>
            ${discount ? `<span class="old-price">${formatPrice(product.price)}</span><span class="product-detail-discount">−${discount.value}%</span>` : ''}
          </div>
          <p class="product-detail-profile">Prix calculé pour le profil ${profileName}.</p>
          ${discount ? `
            <div class="product-detail-promotion">
              <strong>${escapeHtml(discount.label)}</strong>
              <span>${escapeHtml(offerDescription(discount))}</span>
              ${discount.type === 'flash_sale' && discount.endsAt ? `<small>Fin de la vente flash : ${escapeHtml(formatDate(discount.endsAt))}</small>` : ''}
            </div>
          ` : '<p class="product-detail-empty">Aucune réduction applicable pour ce profil.</p>'}
        </section>
        <section class="product-detail-section" aria-labelledby="productInferenceTitle">
          <h3 id="productInferenceTitle">Concepts inférés</h3>
          ${inferredTypes.length ? `
            <div class="product-inference-list">
              ${inferredTypes.map((type, index) => `
                <div class="product-inference">
                  <div class="product-inference-heading">
                    <span><strong>${escapeHtml(type.id)}</strong><small>${escapeHtml(type.label)}</small></span>
                    <button class="why-button" type="button" data-detail-action="why" aria-expanded="false" aria-controls="productWhy${index}">Pourquoi ?</button>
                  </div>
                  <p class="product-inference-why" id="productWhy${index}" hidden>${escapeHtml(conceptExplanation(product, type))}</p>
                </div>
              `).join('')}
            </div>
          ` : '<p class="product-detail-empty">Aucun concept inféré pour ce produit.</p>'}
        </section>
        <div class="product-detail-actions">
          <button class="detail-add-button" type="button" data-detail-action="add" ${product.stock < 1 ? 'disabled' : ''}>Ajouter au panier</button>
          <button class="detail-favorite-button" type="button" data-detail-action="favorite" aria-pressed="${favorites.has(product.id)}">${favorites.has(product.id) ? '♥ Favori' : '♡ Favori'}</button>
        </div>
      </div>
    </div>
    <section class="product-detail-section product-suggestions" aria-labelledby="productSuggestionsTitle">
      <h3 id="productSuggestionsTitle">Produits de la même sous-catégorie</h3>
      <div class="product-suggestion-list">
        ${suggestions.map((suggestion) => `
          <button class="product-suggestion" type="button" data-detail-action="suggestion" data-product-id="${escapeHtml(suggestion.id)}">
            <span class="product-suggestion-icon" aria-hidden="true">${subcategoryIcon(suggestion.subcategoryId)}</span>
            <span class="product-suggestion-copy"><strong>${escapeHtml(suggestion.name)}</strong><small>${formatPrice(currentPrice(suggestion))}</small></span>
            <span aria-hidden="true">→</span>
          </button>
        `).join('')}
      </div>
    </section>
  `;

  const detailImage = productDetailContent.querySelector('.product-detail-image');
  detailImage?.addEventListener('error', () => {
    detailImage.hidden = true;
    productDetailContent.querySelector('.product-detail-fallback').hidden = false;
    const badge = productDetailContent.querySelector('.product-detail-badge');
    if (badge) {
      badge.hidden = false;
      if (!product.imageIndicative) badge.textContent = 'Illustration';
    } else {
      const newBadge = document.createElement('span');
      newBadge.className = 'product-detail-badge';
      newBadge.textContent = 'Illustration';
      productDetailContent.querySelector('.product-detail-media').append(newBadge);
    }
  }, { once: true });
}

function openProductDetails(product, trigger) {
  if (!productDialog.open && trigger) lastProductDialogTrigger = trigger;
  activeDetailProductId = product.id;
  renderProductDetails(product);
  if (productDialog.open) {
    productDetailContent.querySelector('#productDialogTitle').focus({ preventScroll: true });
  } else {
    productDialog.showModal();
  }
}

function offerDescription(promotion) {
  if (promotion.type === 'bundle') return `Pack à ${formatPrice(promotion.value)}`;
  if (promotion.type === 'free_shipping') return `Dès ${formatPrice(promotion.value)} d'achat`;
  if (promotion.type === 'coupon') return `Code ${promotion.code} · -${promotion.value}%`;
  if (promotion.type === 'customer_discount') return `Avantage ${promotion.customerType === 'etudiant' ? 'étudiant' : 'Premium'} · -${promotion.value}%`;
  return `-${promotion.value}% ${promotion.type === 'flash_sale' ? '· Vente flash' : 'sur tous les produits ciblés'}`;
}

function renderOffers() {
  const currentOffers = promotions.filter(isPromotionActive);
  offersGrid.innerHTML = currentOffers.map((promotion) => `
    <article class="offer-card ${promotion.type === 'flash_sale' ? 'flash-offer' : ''}">
      <span class="offer-icon">${promotion.type === 'bundle' ? '✣' : promotion.type === 'free_shipping' ? '↗' : promotion.type === 'coupon' ? '%' : promotion.type === 'customer_discount' ? '◇' : '✦'}</span>
      <div class="offer-copy"><span class="offer-kind">${promotion.type === 'flash_sale' ? 'TEMPS LIMITÉ' : promotion.type.replaceAll('_', ' ').toUpperCase()}</span><strong>${promotion.label}</strong><small>${promotion.description}</small></div>
      <div class="offer-value">${offerDescription(promotion)}${promotion.type === 'flash_sale' ? `<small class="countdown" data-ends="${promotion.endsAt}"></small>` : ''}</div>
    </article>
  `).join('');
  updateCountdowns();
}

function updateCountdowns() {
  document.querySelectorAll('.countdown').forEach((counter) => {
    const remaining = new Date(counter.dataset.ends).getTime() - Date.now();
    if (remaining <= 0) {
      counter.textContent = 'Offre terminée';
      return;
    }
    const days = Math.floor(remaining / 86400000);
    const hours = Math.floor((remaining % 86400000) / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    counter.textContent = `Se termine dans ${days}j ${hours}h ${minutes}m ${seconds}s`;
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove('visible'), 2600);
}

function toggleFavorite(product) {
  if (favorites.has(product.id)) {
    favorites.delete(product.id);
    showToast(`${product.name} retiré des favoris`);
    return false;
  }
  favorites.add(product.id);
  showToast(`${product.name} ajouté aux favoris`);
  return true;
}

function addProductToCart(product) {
  if ((cart.get(product.id) || 0) >= product.stock) {
    showToast('Stock insuffisant pour ajouter cet article.');
    return false;
  }
  cart.set(product.id, (cart.get(product.id) || 0) + 1);
  renderCart();
  showToast(`${product.name} ajouté au panier`);
  return true;
}

function getCartLines() {
  return [...cart.entries()].map(([id, quantity]) => {
    const product = products.find((item) => item.id === id);
    return product ? { product, quantity, unitPrice: currentPrice(product) } : null;
  }).filter(Boolean);
}

function getCartTotalDetails() {
  const lines = getCartLines();
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  let bundleDiscount = 0;
  const remainingQuantity = new Map(cart);
  const bundlePromotions = promotions.filter((promotion) => promotion.type === 'bundle' && isPromotionActive(promotion));
  bundlePromotions.forEach((promotion) => {
    if (!promotion.products || promotion.products.some((id) => !remainingQuantity.has(id))) return;
    const productsInBundle = promotion.products.map((id) => products.find((product) => product.id === id)).filter(Boolean);
    if (productsInBundle.length !== promotion.products.length) return;
    const sets = Math.min(...promotion.products.map((id) => remainingQuantity.get(id)));
    const regularBundlePrice = productsInBundle.reduce((sum, product) => sum + currentPrice(product), 0);
    const setAdjustment = Math.max(0, regularBundlePrice - promotion.value);
    if (setAdjustment > 0) {
      bundleDiscount += setAdjustment * sets;
      for (const productId of promotion.products) {
        remainingQuantity.set(productId, remainingQuantity.get(productId) - sets);
      }
    }
  });

  let total = Math.max(0, subtotal - bundleDiscount);
  const coupon = promotions.find((promotion) => promotion.type === 'coupon' && promotion.code?.toLocaleUpperCase() === appliedCoupon && isPromotionActive(promotion));
  const couponDiscount = coupon ? Math.round(total * coupon.value / 100) : 0;
  total -= couponDiscount;
  const shippingOffer = promotions.find((promotion) => promotion.type === 'free_shipping' && isPromotionActive(promotion));
  const freeShipping = shippingOffer && total >= shippingOffer.value;
  return { subtotal, bundleDiscount, couponDiscount, total, freeShipping, shippingThreshold: shippingOffer?.value || 20000 };
}

function renderCart() {
  const lines = getCartLines();
  const details = getCartTotalDetails();
  cartItems.innerHTML = lines.map(({ product, quantity, unitPrice }) => `
    <div class="cart-item" data-product-id="${product.id}">
      ${product.imageUnavailable ? '' : `<img class="cart-item-image" src="${product.image}" alt="" loading="lazy" decoding="async" onerror="this.hidden=true;this.nextElementSibling.hidden=false" />`}
      <span class="cart-item-emoji"${product.imageUnavailable ? '' : ' hidden'}>${product.emoji || '✦'}</span>
      <span class="cart-item-name"><strong>${product.name}</strong><small>${formatPrice(unitPrice)} / unité</small></span>
      <span class="quantity-controls"><button type="button" data-quantity="-1" aria-label="Retirer un ${product.name}">−</button><span>${quantity}</span><button type="button" data-quantity="1" aria-label="Ajouter un ${product.name}">+</button></span>
    </div>
  `).join('');
  document.querySelector('#cartEmpty').hidden = lines.length > 0;
  cartItems.hidden = lines.length === 0;
  const rows = [
    `<div><span>Sous-total</span><strong>${formatPrice(details.subtotal)}</strong></div>`,
    details.bundleDiscount ? `<div><span>Remise pack</span><strong>− ${formatPrice(details.bundleDiscount)}</strong></div>` : '',
    details.couponDiscount ? `<div><span>Code promo</span><strong>− ${formatPrice(details.couponDiscount)}</strong></div>` : '',
    `<div class="cart-total"><span>Total</span><strong>${formatPrice(details.total)}</strong></div>`
  ];
  document.querySelector('#cartTotals').innerHTML = rows.join('');
  document.querySelector('#shippingNote').textContent = lines.length === 0
    ? ''
    : details.freeShipping ? 'Livraison offerte pour votre commande.' : `Plus que ${formatPrice(Math.max(0, details.shippingThreshold - details.total))} pour bénéficier de la livraison offerte.`;
  document.querySelector('#couponMessage').textContent = appliedCoupon ? `Code ${appliedCoupon} appliqué.` : '';
  cartCount.textContent = lines.reduce((sum, line) => sum + line.quantity, 0);
}

function renderAll() {
  renderProducts(true);
  renderOffers();
  renderCart();
  const heroProduct = products.find((product) => product.subcategoryId === 'sub-ecouteurs' && getBestDiscount(product))
    || products.find((product) => product.subcategoryId === 'sub-ecouteurs');
  if (heroProduct) {
    const heroDiscount = getBestDiscount(heroProduct);
    document.querySelector('#heroDiscount').textContent = heroDiscount ? `-${heroDiscount.value}%` : 'NOVA';
    document.querySelector('#heroProductName').textContent = heroProduct.name;
    document.querySelector('#heroProductPrice').textContent = formatPrice(currentPrice(heroProduct));
  }
}

document.querySelectorAll('.category-card').forEach((button) => {
  button.addEventListener('click', () => {
    selectedCategory = button.dataset.category;
    document.querySelectorAll('.category-card').forEach((card) => card.classList.toggle('active', card === button));
    renderProducts(true);
    document.querySelector('#catalogue').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

searchInput.addEventListener('input', () => renderProducts(true));
[brandFilter, subcategoryFilter, minPriceFilter, maxPriceFilter, promoFilter, affordableFilter, sortSelect].forEach((control) => {
  control.addEventListener('input', () => renderProducts(true));
  control.addEventListener('change', () => renderProducts(true));
});

loadMoreButton.addEventListener('click', () => {
  displayedProductCount += productsPerPage;
  renderProducts();
});

productGrid.addEventListener('click', (event) => {
  const card = event.target.closest('.product-card');
  if (!card) return;
  const product = products.find((item) => item.id === card.dataset.productId);
  if (!product) return;

  if (event.target.closest('.favorite-button')) {
    toggleFavorite(product);
    renderProducts(true);
  } else if (event.target.closest('.add-button')) {
    addProductToCart(product);
  } else if (event.target.closest('.product-open-button, .product-title-button')) {
    openProductDetails(product, event.target.closest('button'));
  }
});

document.querySelector('#closeProductDialog').addEventListener('click', () => productDialog.close());
productDialog.addEventListener('click', (event) => {
  if (event.target === productDialog) productDialog.close();
});
productDialog.addEventListener('close', () => {
  const trigger = lastProductDialogTrigger;
  const matchingCard = [...productGrid.querySelectorAll('.product-card')]
    .find((card) => card.dataset.productId === activeDetailProductId);
  lastProductDialogTrigger = null;
  activeDetailProductId = null;
  if (trigger?.isConnected) trigger.focus();
  else (matchingCard?.querySelector('.product-title-button') || productGrid).focus({ preventScroll: true });
});
productDetailContent.addEventListener('click', (event) => {
  const button = event.target.closest('[data-detail-action]');
  if (!button) return;

  if (button.dataset.detailAction === 'why') {
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded));
    button.closest('.product-inference').querySelector('.product-inference-why').hidden = expanded;
  } else if (button.dataset.detailAction === 'add') {
    const product = products.find((item) => item.id === activeDetailProductId);
    if (product) addProductToCart(product);
  } else if (button.dataset.detailAction === 'favorite') {
    const product = products.find((item) => item.id === activeDetailProductId);
    if (!product) return;
    const isFavorite = toggleFavorite(product);
    button.setAttribute('aria-pressed', String(isFavorite));
    button.textContent = isFavorite ? '♥ Favori' : '♡ Favori';
    const card = [...productGrid.querySelectorAll('.product-card')]
      .find((item) => item.dataset.productId === product.id);
    const cardButton = card?.querySelector('.favorite-button');
    if (cardButton) {
      cardButton.setAttribute('aria-pressed', String(isFavorite));
      cardButton.setAttribute('aria-label', `${isFavorite ? 'Retirer' : 'Ajouter'} ${product.name} ${isFavorite ? 'des' : 'aux'} favoris`);
    }
  } else if (button.dataset.detailAction === 'suggestion') {
    const product = products.find((item) => item.id === button.dataset.productId);
    if (product) openProductDetails(product);
  }
});

document.querySelector('#cartButton').addEventListener('click', () => {
  renderCart();
  cartDialog.showModal();
});
document.querySelector('#closeCart').addEventListener('click', () => cartDialog.close());
cartDialog.addEventListener('click', (event) => {
  if (event.target === cartDialog) cartDialog.close();
});

cartItems.addEventListener('click', (event) => {
  const button = event.target.closest('[data-quantity]');
  if (!button) return;
  const row = button.closest('.cart-item');
  const product = products.find((item) => item.id === row.dataset.productId);
  if (!product) return;
  const updatedQuantity = (cart.get(product.id) || 0) + Number(button.dataset.quantity);
  if (updatedQuantity <= 0) cart.delete(product.id);
  else if (updatedQuantity <= product.stock) cart.set(product.id, updatedQuantity);
  renderCart();
});

document.querySelector('#couponForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const code = document.querySelector('#couponInput').value.trim().toLocaleUpperCase();
  const validCoupon = promotions.find((promotion) => promotion.type === 'coupon' && promotion.code?.toLocaleUpperCase() === code && isPromotionActive(promotion));
  if (!validCoupon) {
    appliedCoupon = '';
    document.querySelector('#couponMessage').textContent = 'Code promo invalide ou expiré.';
    renderCart();
    document.querySelector('#couponMessage').textContent = 'Code promo invalide ou expiré.';
    return;
  }
  appliedCoupon = code;
  renderCart();
});
document.querySelector('#customerType').addEventListener('change', () => {
  const headerProfile = document.querySelector('#customerProfile');
  headerProfile.value = document.querySelector('#customerType').value === 'etudiant' ? 'student' : document.querySelector('#customerType').value;
  customerProfile = headerProfile.value;
  renderProducts(true);
  renderCart();
});

document.querySelector('#customerProfile').addEventListener('change', (event) => {
  customerProfile = event.target.value;
  const cartProfile = document.querySelector('#customerType');
  cartProfile.value = customerProfile === 'student' ? 'etudiant' : customerProfile;
  renderProducts(true);
  renderCart();
  showToast(customerProfile === 'visitor' ? 'Profil visiteur sélectionné.' : `Profil ${customerProfile === 'student' ? 'étudiant' : 'premium'} sélectionné.`);
});

document.querySelector('#newsletterForm').addEventListener('submit', (event) => {
  event.preventDefault();
  showToast('Merci ! Vous êtes bien inscrit(e) à la newsletter.');
  event.currentTarget.reset();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && productDialog.open) {
    event.preventDefault();
    productDialog.close();
    return;
  }
  if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
    event.preventDefault();
    searchInput.focus();
  }
});

async function loadCatalog() {
  const [dataResponse, ontologyResponse] = await Promise.all([
    fetch('data/products.json'),
    fetch('ontologie/ontology.json')
  ]);
  if (!dataResponse.ok) throw new Error(`Impossible de charger data/products.json (${dataResponse.status}).`);
  if (!ontologyResponse.ok) throw new Error(`Impossible de charger ontologie/ontology.json (${ontologyResponse.status}).`);
  const [data, ontology] = await Promise.all([dataResponse.json(), ontologyResponse.json()]);
  if (!Array.isArray(data.products) || !Array.isArray(data.promotions)) {
    throw new Error('Le fichier products.json doit contenir les tableaux products et promotions.');
  }
  if (!window.NovaInference) throw new Error('Le module js/inference.js est absent ou invalide.');
  products = data.products;
  promotions = data.promotions;
  brands = Array.isArray(data.brands) ? data.brands : [];
  categories = Array.isArray(data.categories) ? data.categories : [];
  customers = Array.isArray(data.customers) ? data.customers : [];
  reasoner = window.NovaInference.createReasoner(ontology);
  definedConceptIds = new Set(ontology.equivalentClasses.map((definition) => definition.id));
  initializeFilters();
  renderAll();
  window.setInterval(updateCountdowns, 1000);
}

loadCatalog().catch((error) => {
  console.error(error);
  productGrid.hidden = true;
  document.querySelector('#emptyState').hidden = false;
  document.querySelector('#emptyState').textContent = 'Le catalogue n’a pas pu être chargé. Vérifiez que le site est servi par un serveur web et que products.json est disponible.';
  showToast('Erreur de chargement du catalogue.');
});
