(function () {
  "use strict";

  var STORAGE_KEY = "mercury-3c-cart";
  var payload = window.STORE_PAYLOAD || { meta: {}, products: [] };
  var products = Array.isArray(payload.products) ? payload.products : [];
  var productMap = new Map(products.map(function (item) {
    return [item.id, item];
  }));

  function formatPrice(value) {
    return new Intl.NumberFormat("zh-TW", {
      style: "currency",
      currency: "TWD",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  }

  function percentOff(price, listPrice) {
    if (!price || !listPrice || listPrice <= price) {
      return "";
    }

    return Math.round((1 - price / listPrice) * 100) + "% OFF";
  }

  function getCart() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch (error) {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    updateCartBadges();
  }

  function addToCart(productId, amount) {
    var quantity = Math.max(1, Number(amount) || 1);
    var cart = getCart();
    var existing = cart.find(function (item) {
      return item.productId === productId;
    });

    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.push({ productId: productId, quantity: quantity });
    }

    saveCart(cart);
  }

  function updateCart(productId, quantity) {
    var cart = getCart()
      .map(function (item) {
        if (item.productId === productId) {
          return { productId: item.productId, quantity: quantity };
        }
        return item;
      })
      .filter(function (item) {
        return item.quantity > 0;
      });

    saveCart(cart);
  }

  function cartCount() {
    return getCart().reduce(function (sum, item) {
      return sum + item.quantity;
    }, 0);
  }

  function cartItems() {
    return getCart()
      .map(function (item) {
        var product = productMap.get(item.productId);
        if (!product) {
          return null;
        }

        return {
          product: product,
          quantity: item.quantity,
          subtotal: item.quantity * Number(product.price || 0),
        };
      })
      .filter(Boolean);
  }

  function cartSubtotal() {
    return cartItems().reduce(function (sum, item) {
      return sum + item.subtotal;
    }, 0);
  }

  function updateCartBadges() {
    var count = cartCount();
    document.querySelectorAll("[data-cart-count]").forEach(function (node) {
      node.textContent = count;
    });
  }

  function getProduct(id) {
    return productMap.get(id) || null;
  }

  function queryParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function productCard(item) {
    var off = percentOff(item.price, item.listPrice);
    return [
      '<article class="product-card">',
      '  <div class="product-card__media">',
      '    <span class="source-chip source-chip--' + item.themeTone + '">' + item.sourceShortLabel + "</span>",
      off ? '    <span class="discount-chip">' + off + "</span>" : "",
      '    <img src="' + item.image + '" alt="' + item.title + '">',
      "  </div>",
      '  <div class="product-card__body">',
      '    <p class="product-card__meta">' + item.categoryLabel + " / " + item.brand + "</p>",
      '    <h3 class="product-card__title">' + item.title + "</h3>",
      '    <p class="product-card__desc">' + item.description + "</p>",
      '    <div class="product-card__price-row">',
      '      <strong>' + formatPrice(item.price) + "</strong>",
      item.listPrice > item.price ? '      <span>' + formatPrice(item.listPrice) + "</span>" : "",
      "    </div>",
      '    <div class="product-card__actions">',
      '      <a class="btn btn--ghost" href="product.html?id=' + encodeURIComponent(item.id) + '">看介紹</a>',
      '      <button class="btn btn--solid" type="button" data-add-to-cart="' + item.id + '">加入購物車</button>',
      "    </div>",
      "  </div>",
      "</article>",
    ].join("");
  }

  function bindAddToCart(root) {
    root.querySelectorAll("[data-add-to-cart]").forEach(function (button) {
      button.addEventListener("click", function () {
        addToCart(button.getAttribute("data-add-to-cart"), 1);
        renderCartSummary();
        renderMiniCart(document.querySelector("[data-mini-cart]"));
      });
    });
  }

  function renderMiniCart(root) {
    if (!root) {
      return;
    }

    var items = cartItems();
    if (!items.length) {
      root.innerHTML = '<div class="cart-empty">購物車目前是空的，先挑幾台主力機種再結帳。</div>';
      return;
    }

    root.innerHTML = items
      .map(function (entry) {
        return [
          '<div class="cart-row">',
          '  <img src="' + entry.product.image + '" alt="' + entry.product.title + '">',
          '  <div class="cart-row__body">',
          '    <p>' + entry.product.title + "</p>",
          '    <span>' + formatPrice(entry.product.price) + " x " + entry.quantity + "</span>",
          "  </div>",
          '  <div class="cart-row__controls">',
          '    <button type="button" data-cart-step="' + entry.product.id + '" data-step="-1">-</button>',
          '    <strong>' + entry.quantity + "</strong>",
          '    <button type="button" data-cart-step="' + entry.product.id + '" data-step="1">+</button>',
          "  </div>",
          "</div>",
        ].join("");
      })
      .join("");

    root.querySelectorAll("[data-cart-step]").forEach(function (button) {
      button.addEventListener("click", function () {
        var productId = button.getAttribute("data-cart-step");
        var step = Number(button.getAttribute("data-step") || 0);
        var current = getCart().find(function (item) {
          return item.productId === productId;
        });

        if (!current) {
          return;
        }

        updateCart(productId, current.quantity + step);
        renderMiniCart(root);
        renderCartSummary();
      });
    });
  }

  function renderCartSummary() {
    var totalNode = document.querySelector("[data-cart-subtotal]");
    if (totalNode) {
      totalNode.textContent = formatPrice(cartSubtotal());
    }
    updateCartBadges();
  }

  function filterProducts(state) {
    return products.filter(function (item) {
      var matchesCategory = state.category === "all" || item.category === state.category;
      var matchesSource = state.source === "all" || item.source === state.source;
      var query = state.query.trim().toLowerCase();
      var haystack = (item.title + " " + item.brand + " " + item.sourceLabel).toLowerCase();
      var matchesQuery = !query || haystack.indexOf(query) !== -1;

      return matchesCategory && matchesSource && matchesQuery;
    });
  }

  function sortProducts(list, sortBy) {
    var cloned = list.slice();

    if (sortBy === "price-asc") {
      return cloned.sort(function (a, b) {
        return a.price - b.price;
      });
    }

    if (sortBy === "price-desc") {
      return cloned.sort(function (a, b) {
        return b.price - a.price;
      });
    }

    return cloned;
  }

  function initShop() {
    var grid = document.querySelector("[data-product-grid]");
    if (!grid) {
      return;
    }

    var state = {
      category: "all",
      source: "all",
      query: "",
      sort: "featured",
    };

    function draw() {
      var items = sortProducts(filterProducts(state), state.sort);
      grid.innerHTML = items.map(productCard).join("");
      bindAddToCart(grid);

      var countNode = document.querySelector("[data-result-count]");
      if (countNode) {
        countNode.textContent = items.length;
      }
    }

    document.querySelectorAll("[data-filter-category]").forEach(function (button) {
      button.addEventListener("click", function () {
        document.querySelectorAll("[data-filter-category]").forEach(function (node) {
          node.classList.remove("is-active");
        });
        button.classList.add("is-active");
        state.category = button.getAttribute("data-filter-category");
        draw();
      });
    });

    document.querySelectorAll("[data-filter-source]").forEach(function (button) {
      button.addEventListener("click", function () {
        document.querySelectorAll("[data-filter-source]").forEach(function (node) {
          node.classList.remove("is-active");
        });
        button.classList.add("is-active");
        state.source = button.getAttribute("data-filter-source");
        draw();
      });
    });

    var search = document.querySelector("[data-shop-search]");
    if (search) {
      search.addEventListener("input", function () {
        state.query = search.value;
        draw();
      });
    }

    var sort = document.querySelector("[data-shop-sort]");
    if (sort) {
      sort.addEventListener("change", function () {
        state.sort = sort.value;
        draw();
      });
    }

    renderMiniCart(document.querySelector("[data-mini-cart]"));
    renderCartSummary();
    draw();
  }

  function initProduct() {
    var shell = document.querySelector("[data-product-shell]");
    if (!shell) {
      return;
    }

    var product = getProduct(queryParam("id")) || products[0];

    if (!product) {
      shell.innerHTML = '<div class="empty-state">找不到這個商品，請回購物頁重新選擇。</div>';
      return;
    }

    var related = products
      .filter(function (item) {
        return item.category === product.category && item.id !== product.id;
      })
      .slice(0, 4);

    shell.innerHTML = [
      '<section class="product-hero-card">',
      '  <div class="product-hero-card__media">',
      '    <span class="source-chip source-chip--' + product.themeTone + '">' + product.sourceLabel + "</span>",
      '    <img src="' + product.image + '" alt="' + product.title + '">',
      "  </div>",
      '  <div class="product-hero-card__body">',
      '    <p class="eyebrow">商品介紹 / ' + product.categoryLabel + "</p>",
      '    <h1>' + product.title + "</h1>",
      '    <p class="product-brand-line">' + product.brand + " ・ 資料整理日期 " + product.collectedAt + "</p>",
      '    <p class="lead">' + product.description + "</p>",
      '    <div class="product-hero-card__price">',
      '      <strong>' + formatPrice(product.price) + "</strong>",
      product.listPrice > product.price ? '      <span>' + formatPrice(product.listPrice) + "</span>" : "",
      "    </div>",
      '    <div class="product-hero-card__actions">',
      '      <button class="btn btn--solid" type="button" data-product-add="' + product.id + '">加入購物車</button>',
      '      <a class="btn btn--ghost" href="' + product.url + '" target="_blank" rel="noreferrer noopener">前往原始賣場</a>',
      "    </div>",
      '    <ul class="feature-list">',
      product.features
        .map(function (item) {
          return "<li>" + item + "</li>";
        })
        .join(""),
      "    </ul>",
      "  </div>",
      "</section>",
      '<section class="detail-grid">',
      '  <article class="detail-card">',
      "    <h2>重點規格</h2>",
      '    <div class="spec-grid">',
      product.specs
        .map(function (item) {
          return [
            '<div class="spec-item">',
            "  <span>" + item.label + "</span>",
            "  <strong>" + item.value + "</strong>",
            "</div>",
          ].join("");
        })
        .join(""),
      "    </div>",
      "  </article>",
      '  <article class="detail-card">',
      "    <h2>選購建議</h2>",
      '    <p class="detail-copy">這個頁面採用品牌型形象頁的呈現方式，把平台來源、價格與規格整合在同一個閱讀節奏內，方便用戶先理解產品，再進入購物頁比價與下單。</p>',
      '    <p class="detail-copy">若你要做進一步商業化，可再把會員、付款流程與即時庫存串進來；目前版本先把商品介紹、購物體驗與品牌視覺完整建立。</p>',
      "  </article>",
      "</section>",
      '<section class="related-section">',
      "  <div class=\"section-head\"><p class=\"eyebrow\">More Picks</p><h2>同類別延伸商品</h2></div>",
      '  <div class="product-grid compact-grid">',
      related.map(productCard).join(""),
      "  </div>",
      "</section>",
    ].join("");

    bindAddToCart(shell);
    var directButton = shell.querySelector("[data-product-add]");
    if (directButton) {
      directButton.addEventListener("click", function () {
        addToCart(product.id, 1);
        renderCartSummary();
      });
    }
  }

  function initHome() {
    var featured = document.querySelector("[data-featured-grid]");
    if (featured) {
      featured.innerHTML = products.slice(0, 6).map(productCard).join("");
      bindAddToCart(featured);
    }

    var curated = document.querySelector("[data-curated-strip]");
    if (curated) {
      curated.innerHTML = products.slice(6, 12).map(productCard).join("");
      bindAddToCart(curated);
    }
  }

  function initShared() {
    updateCartBadges();
    renderCartSummary();
    var miniCart = document.querySelector("[data-mini-cart]");
    if (miniCart) {
      renderMiniCart(miniCart);
    }

    document.querySelectorAll("[data-cart-open]").forEach(function (button) {
      button.addEventListener("click", function () {
        var target = document.querySelector("#cart-panel");
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initShared();
    initHome();
    initShop();
    initProduct();
  });
})();
