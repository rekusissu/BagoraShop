const photoFolder = 'assets/images/products/';
const products = [
  { id: 'handbag', name: 'Handbag', category: 'Handbags', price: 599, photo: 'handbag.jpeg',
    description: 'A pink handbag with a curved silhouette and gold-tone hardware.' },
  { id: 'backpack', name: 'Backpack', category: 'Backpacks', price: 799, photo: 'backpack.jpeg',
    description: 'A compact blue backpack with a front pocket and top carry handle.' },
  { id: 'shoulder', name: 'Shoulder Bag', category: 'Shoulder Bags', price: 699, photo: 'shoulder-bag.jpeg',
    description: 'A pink patterned shoulder bag with long straps and a matching pouch pictured.' },
  { id: 'tote', name: 'Tote Bag', category: 'Tote Bags', price: 749, photo: 'tote-bag.jpeg',
    description: 'A brown tote with long handles and a matching pouch pictured.' },
  { id: 'crossbody', name: 'Crossbody Bag', category: 'Crossbody Bags', price: 649, photo: 'crossbody-bag.jpeg',
    description: 'A bright pink crossbody bag with a structured shape and a front buckle.' },
  { id: 'quilted', name: 'Quilted Bag', category: 'Quilted Bags', price: 899, photo: 'quilted-bag.jpeg',
    description: 'A pink diamond-quilted bag with a gold-tone chain handle.' },
];
const productById = new Map(products.map(product => [product.id, product]));
const featured = ['tote', 'backpack', 'shoulder', 'crossbody'].map(id => productById.get(id));
const formatPrice = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const categories = ['All Bags', ...products.map(product => product.category)];
const pageTitles = {
  home: 'Find Your Perfect Bag',
  products: 'Our Bags',
  about: 'About Our Store',
  contact: 'Get in Touch',
};

const byId = id => document.getElementById(id);
const main = byId('main');
const actionSlot = document.querySelector('.header-action-slot');
const headerActions = actionSlot.querySelector('.header-actions');
const searchDialog = byId('search-dialog');
const searchInput = byId('search-input');
const suggestions = byId('search-suggestions');
const cartDialog = byId('cart-dialog');
const productDialog = byId('product-dialog');
const socialDialog = byId('social-dialog');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const feedbackTimers = new WeakMap();
const cart = readCart();
let activeCategory = categories[0];
let search = '';
let activePage;
let cartAnimation;
let cartFlight;

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem('bagora-cart') || '{}') || {};
    return new Map(products
      .filter(({ id }) => Number.isInteger(saved[id]) && saved[id] > 0 && saved[id] <= 99)
      .map(({ id }) => [id, saved[id]]));
  } catch {
    return new Map();
  }
}

function money(amount) {
  return formatPrice.format(amount);
}

function setPhoto(image, product, description = product.name) {
  image.src = photoFolder + product.photo;
  image.alt = description;
}

function findBags(query, collection = products) {
  const term = query.trim().toLowerCase();
  if (!term) return collection;

  const words = term.split(/\s+/);
  return collection.map(product => {
    const name = product.name.toLowerCase();
    const searchText = [name, product.category.toLowerCase(), product.description.toLowerCase(), 'bags'].join(' ');
    const score = name.startsWith(term) ? 0 : name.includes(term) ? 1 : 2;
    return { product, score, matches: words.every(word => searchText.includes(word)) };
  })
    .filter(result => result.matches)
    .sort((first, second) => first.score - second.score)
    .map(result => result.product);
}

function renderSuggestions() {
  const query = searchInput.value.trim();
  const matches = query ? findBags(query) : featured;
  const options = matches.map(product => {
    const option = document.createElement('li');
    option.id = 'search-option-' + product.id;
    option.dataset.product = product.id;
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    option.innerHTML = '<img width="48" height="48" alt="">' +
      '<div class="suggestion-description"><strong></strong><span></span></div>' +
      '<span class="suggestion-price"></span><span class="suggestion-arrow" aria-hidden="true">›</span>';
    setPhoto(option.querySelector('img'), product, '');
    option.querySelector('strong').textContent = product.name;
    option.querySelector('.suggestion-description span').textContent = product.category;
    option.querySelector('.suggestion-price').textContent = money(product.price);
    return option;
  });
  suggestions.replaceChildren(...options);
  suggestions.hidden = matches.length === 0;
  searchInput.removeAttribute('aria-activedescendant');
  searchInput.setAttribute('aria-expanded', String(matches.length > 0));

  let status = 'Featured bags';
  if (query) {
    status = matches.length === 0 ? 'No matching bags. Try a color or style, like “pink” or “tote”.'
      : matches.length + (matches.length === 1 ? ' matching bag' : ' matching bags');
  }
  byId('search-status').textContent = status;
  const submit = byId('search-submit');
  submit.firstChild.textContent = query ? 'View results ' : 'View all bags ';
  submit.hidden = matches.length === 0;
}

function openSuggestion(option) {
  searchDialog.close();
  showProduct(option.dataset.product);
}

function renderCards(target, collection) {
  const cards = collection.map(product => {
    const fragment = byId('product-card').content.cloneNode(true);
    fragment.querySelectorAll('[data-detail]').forEach(button => {
      button.dataset.detail = product.id;
      button.setAttribute('aria-label', 'View ' + product.name + ' details');
    });
    setPhoto(fragment.querySelector('img'), product, '');
    fragment.querySelector('.product-name').textContent = product.name;
    fragment.querySelector('.product-price').textContent = money(product.price);
    const add = fragment.querySelector('[data-add]');
    add.dataset.add = product.id;
    add.setAttribute('aria-label', 'Add ' + product.name + ' to cart');
    return fragment;
  });
  target.replaceChildren(...cards);
}

function renderCatalog() {
  const inCategory = products.filter(product => activeCategory === categories[0] || product.category === activeCategory);
  const matches = findBags(search, inCategory);
  renderCards(byId('catalog-grid'), matches);
  const countLabel = matches.length + (matches.length === 1 ? ' bag found' : ' bags found');
  byId('catalog-status').textContent = countLabel;
  byId('empty-results').hidden = matches.length > 0;
  byId('search-summary').hidden = !search;
  byId('search-label').textContent = search ? 'Results for “' + search + '”' : '';
  byId('search-count').textContent = countLabel;
  byId('categories').querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.textContent === activeCategory));
  });
}

function showPage(moveFocus = false) {
  const hash = window.location.hash.slice(1);
  const page = Object.hasOwn(pageTitles, hash) ? hash : 'home';
  if (page === activePage) return;
  cartFlight?.cancel();
  main.querySelectorAll('[data-page]').forEach(section => { section.hidden = section.id !== page; });
  document.querySelectorAll('.main-nav a').forEach(link => {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = 'Bagora | ' + pageTitles[page];
  activePage = page;
  if (moveFocus) {
    const destination = page === 'products' && search ? byId('search-label') : main;
    destination.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function updateCart(id, change) {
  if (!productById.has(id)) return;
  const quantity = Math.max(0, Math.min(99, (cart.get(id) || 0) + change));
  if (quantity) cart.set(id, quantity);
  else cart.delete(id);
  try {
    localStorage.setItem('bagora-cart', JSON.stringify(Object.fromEntries(cart)));
  } catch {}
  renderCart();
}

function renderCart() {
  let total = 0;
  let count = 0;
  const orderLines = [];
  const rows = [...cart].map(([id, quantity]) => {
    const product = productById.get(id);
    const lineTotal = product.price * quantity;
    total += lineTotal;
    count += quantity;
    orderLines.push(quantity + ' × ' + product.name + ' — ' + money(lineTotal));
    const row = document.createElement('li');
    row.className = 'cart-item';
    row.innerHTML = '<img alt=""><div><h3></h3><p></p>' +
      '<button class="cart-remove" type="button" data-change="remove">Remove</button></div>' +
      '<div class="quantity"><button type="button" data-change="-1">−</button>' +
      '<span></span><button type="button" data-change="1">+</button></div>';
    setPhoto(row.querySelector('img'), product, '');
    row.querySelector('h3').textContent = product.name;
    row.querySelector('p').textContent = money(lineTotal);
    row.querySelector('.quantity span').textContent = quantity;
    row.querySelectorAll('[data-change]').forEach(button => {
      button.dataset.product = id;
      if (button.dataset.change === 'remove') {
        button.setAttribute('aria-label', 'Remove ' + product.name + ' from cart');
        return;
      }
      const increase = button.dataset.change === '1';
      button.disabled = increase ? quantity === 99 : quantity === 1;
      button.setAttribute('aria-label', (increase ? 'Increase' : 'Decrease') + ' quantity of ' + product.name);
    });
    return row;
  });
  byId('cart-items').replaceChildren(...rows);
  byId('cart-count').textContent = count;
  byId('cart-count').hidden = count === 0;
  byId('open-cart').setAttribute('aria-label', count ? 'Open cart, ' + count + (count === 1 ? ' item' : ' items') : 'Open cart');
  byId('cart-summary').hidden = count === 0;
  byId('cart-empty').hidden = count > 0;
  byId('cart-total').textContent = money(total);
  const inquiry = ['Hello Bagora,', '', 'I would like to ask about ordering:', ...orderLines, '',
    'Subtotal: ' + money(total), '', 'Please confirm availability, delivery options, and any first-order discount.'].join('\n');
  byId('order-link').href = 'mailto:support@bagora.com?subject=Bagora%20order%20inquiry&body=' + encodeURIComponent(inquiry);
}

function showProduct(id) {
  const product = productById.get(id);
  const detail = byId('product-detail');
  detail.innerHTML = '<h2 id="product-title"></h2><img alt=""><p></p><p><strong></strong></p>' +
    '<button class="button" type="button" data-add>Add to cart</button>';
  detail.querySelector('h2').textContent = product.name;
  setPhoto(detail.querySelector('img'), product, product.description);
  detail.querySelector('p').textContent = product.description;
  detail.querySelector('strong').textContent = money(product.price);
  const add = detail.querySelector('[data-add]');
  add.dataset.add = id;
  add.setAttribute('aria-label', 'Add ' + product.name + ' to cart');
  byId('detail-add-status').textContent = '';
  productDialog.showModal();
}

function showCartFeedback(button, label, message) {
  clearTimeout(feedbackTimers.get(button));
  button.toggleAttribute('data-added', label === '✓ Added');
  button.textContent = label;
  byId(productDialog.contains(button) ? 'detail-add-status' : 'cart-add-status').textContent = message;
  feedbackTimers.set(button, setTimeout(() => {
    delete button.dataset.added;
    button.textContent = 'Add to cart';
  }, 1500));
}

function animateToCart(button, product) {
  if (reducedMotion.matches) return;
  cartFlight?.cancel();

  if (productDialog.open) {
    cartFlight = button.animate([{ scale: '1' }, { scale: '1.06', offset: .4 }, { scale: '1' }], {
      duration: 420, easing: 'ease-out',
    });
    return;
  }

  const cartButton = byId('open-cart');
  const cartBounds = cartButton.getBoundingClientRect();
  let target = cartButton;
  if (cartBounds.top < 0 || cartBounds.bottom > window.innerHeight) {
    target = document.createElement('span');
    target.className = 'cart-flight-target';
    target.setAttribute('aria-hidden', 'true');
    target.append(cartButton.querySelector('svg').cloneNode(true));
    document.body.append(target);
  }

  const start = button.getBoundingClientRect();
  const end = target.getBoundingClientRect();
  const x = end.left + end.width / 2 - (start.left + start.width / 2);
  const y = end.top + end.height / 2 - (start.top + start.height / 2);
  const image = document.createElement('img');
  image.className = 'cart-flight-image';
  image.style.left = start.left + start.width / 2 + 'px';
  image.style.top = start.top + start.height / 2 + 'px';
  setPhoto(image, product, '');
  document.body.append(image);

  const flight = image.animate([
    { transform: 'translate(0, 0) scale(.85)', opacity: 1 },
    { transform: 'translate(' + x * .5 + 'px, ' + (y * .5 - 22) + 'px)', opacity: 1, offset: .56 },
    { transform: 'translate(' + x + 'px, ' + y + 'px) scale(.25)', opacity: 0 },
  ], { duration: 900, easing: 'cubic-bezier(.33,.08,.4,1)' });
  cartFlight = flight;
  const cleanup = () => {
    image.remove();
    if (target !== cartButton) target.remove();
  };
  flight.oncancel = cleanup;
  flight.onfinish = () => {
    cleanup();
    cartAnimation?.cancel();
    cartAnimation = byId('cart-count').animate(
      [{ scale: '1' }, { scale: '1.22', offset: .4 }, { scale: '1' }],
      { duration: 340, easing: 'ease-out' },
    );
  };
}

categories.forEach(category => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = category;
  button.addEventListener('click', () => {
    activeCategory = category;
    renderCatalog();
  });
  byId('categories').append(button);
});

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { add, detail, change, product, social } = button.dataset;
  if (add) {
    const bag = productById.get(add);
    if (cart.get(add) === 99) {
      showCartFeedback(button, 'Limit reached', 'The cart limit is 99 per bag.');
      return;
    }
    updateCart(add, 1);
    showCartFeedback(button, '✓ Added', bag.name + ' added to your cart. Quantity: ' + cart.get(add) + '.');
    animateToCart(button, bag);
  }
  if (detail) showProduct(detail);
  if (change) {
    const items = byId('cart-items');
    const rows = Array.from(items.children);
    const previousIndex = rows.indexOf(button.closest('.cart-item'));
    const remove = change === 'remove';
    const name = productById.get(product).name;
    updateCart(product, remove ? -cart.get(product) : Number(change));
    byId('cart-status').textContent = remove
      ? name + ' removed from cart.'
      : name + ' quantity: ' + cart.get(product) + '.';

    const row = items.children[previousIndex] || items.lastElementChild;
    const matchingControl = !remove && row?.querySelector('[data-change="' + change + '"]:enabled');
    (matchingControl || row?.querySelector('.cart-remove') || cartDialog.querySelector('.dialog-close button')).focus();
  }
  if (social) {
    byId('social-title').textContent = social;
    socialDialog.showModal();
  }
});

byId('open-search').addEventListener('click', () => {
  searchInput.value = '';
  renderSuggestions();
  searchDialog.showModal();
});

searchInput.addEventListener('input', renderSuggestions);
searchInput.addEventListener('keydown', event => {
  if (event.isComposing) return;
  const options = Array.from(suggestions.children);
  const activeId = searchInput.getAttribute('aria-activedescendant');
  const index = options.findIndex(option => option.id === activeId);
  const active = options[index];

  if (event.key === 'Enter' && active) {
    event.preventDefault();
    openSuggestion(active);
    return;
  }
  if (!options.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  const nextIndex = event.key === 'ArrowDown'
    ? (index + 1) % options.length
    : (index < 0 ? options.length - 1 : (index - 1 + options.length) % options.length);
  const next = options[nextIndex];
  active?.setAttribute('aria-selected', 'false');
  next.setAttribute('aria-selected', 'true');
  searchInput.setAttribute('aria-activedescendant', next.id);
  next.scrollIntoView({ block: 'nearest' });
});

suggestions.addEventListener('click', event => {
  const option = event.target.closest('[role="option"]');
  if (option) openSuggestion(option);
});

byId('open-cart').addEventListener('click', () => {
  byId('cart-status').textContent = '';
  cartDialog.showModal();
});

byId('search-form').addEventListener('submit', event => {
  event.preventDefault();
  search = searchInput.value.trim();
  activeCategory = categories[0];
  renderCatalog();
  searchDialog.close();
  if (activePage === 'products') (search ? byId('search-label') : main).focus();
  else window.location.hash = 'products';
});

byId('clear-search').addEventListener('click', () => {
  search = '';
  renderCatalog();
  byId('categories').querySelector('[aria-pressed="true"]').focus();
});

byId('learn-more').addEventListener('click', event => {
  const mission = byId('mission');
  mission.hidden = !mission.hidden;
  event.currentTarget.setAttribute('aria-expanded', String(!mission.hidden));
  event.currentTarget.firstChild.textContent = mission.hidden ? 'Learn more ' : 'Show less ';
});

byId('contact-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const message = [form.get('message'), '', 'From: ' + form.get('name'), 'Email: ' + form.get('email')].join('\n');
  byId('contact-status').hidden = false;
  window.location.href = 'mailto:support@bagora.com?subject=Bagora%20website%20inquiry&body=' + encodeURIComponent(message);
});

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});
window.addEventListener('hashchange', () => showPage(true));
renderCards(byId('featured-grid'), featured);
renderCatalog();
renderCart();
showPage();

const syncHeaderActions = () => {
  headerActions.classList.toggle('is-floating', actionSlot.getBoundingClientRect().top <= 8);
};
syncHeaderActions();
window.addEventListener('scroll', syncHeaderActions, { passive: true });
window.addEventListener('resize', syncHeaderActions);

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach(({ target }) => {
      target.classList.add('is-revealed');
      reveal.unobserve(target);
    });
  }, { threshold: .12 });
  document.querySelectorAll('[data-reveal]').forEach(section => reveal.observe(section));
}
