/*
  CouponBoard - script.js
  Shared code for every page after login.
  Each page only has some of the boards/forms, so at the bottom of this file
  we check which elements exist on the current page and only start those.

  Data sources:
    - Live web deals: CheapShark API (https://apidocs.cheapshark.com)
      Free, no API key. Real PC game prices from Steam, GOG, Epic and more.
    - Community coupons: posted by users, saved in localStorage "cb_coupons"
      (the board starts empty - nothing is typed in by us).
    - Wallet: each user's saved deals and coupons, in localStorage
      "cb_wallet_<username>".
*/

const CHEAPSHARK = "https://www.cheapshark.com";
let currentUser = null; // set by requireLogin() at the bottom
let coupons = [];

/* =========================================
   COMMUNITY COUPONS (saving & loading)
   ========================================= */
function loadCoupons() {
  let saved = localStorage.getItem("cb_coupons");
  coupons = saved ? JSON.parse(saved) : [];
}

function saveCoupons() {
  localStorage.setItem("cb_coupons", JSON.stringify(coupons));
}

// true if the date (YYYY-MM-DD) is before today
function isExpired(date) {
  let now = new Date();
  let month = String(now.getMonth() + 1).padStart(2, "0");
  let day = String(now.getDate()).padStart(2, "0");
  let today = now.getFullYear() + "-" + month + "-" + day;
  return date < today;
}

/* =========================================
   WALLET (new feature): save deals and coupons to your own page
   ========================================= */
function walletKey() {
  return "cb_wallet_" + currentUser.toLowerCase();
}

function getWallet() {
  return JSON.parse(localStorage.getItem(walletKey())) || [];
}

function setWallet(items) {
  localStorage.setItem(walletKey(), JSON.stringify(items));
}

function isInWallet(id) {
  return getWallet().some((item) => item.id === id);
}

// Adds the item if it isn't saved yet, removes it if it is.
// Returns true if the item is now in the wallet.
function toggleWallet(item) {
  let items = getWallet();
  let index = items.findIndex((w) => w.id === item.id);
  if (index >= 0) {
    items.splice(index, 1);
    setWallet(items);
    return false;
  }
  items.unshift(item);
  setWallet(items);
  return true;
}

// Makes a "Save" button that adds/removes an item from the wallet
function makeSaveButton(item) {
  let btn = document.createElement("button");
  btn.className = "save-btn";

  function refresh() {
    let saved = isInWallet(item.id);
    btn.textContent = saved ? "★ Saved" : "☆ Save";
    btn.classList.toggle("saved", saved);
  }

  btn.onclick = function () {
    toggleWallet(item);
    refresh();
    // On the wallet page, removing something should redraw the page
    if (document.getElementById("wallet-coupons")) showWallet();
  };
  refresh();
  return btn;
}

/* =========================================
   CARD BUILDERS
   ========================================= */

// One community coupon as a sticky note
function createCouponCard(c) {
  let expired = isExpired(c.expires);
  let card = document.createElement("div");
  card.className = expired ? "card expired" : "card";

  let discount = document.createElement("p");
  discount.className = "discount";
  discount.textContent = c.discount;

  let store = document.createElement("h3");
  store.textContent = c.store;

  let deal = document.createElement("p");
  deal.textContent = c.deal;

  let expires = document.createElement("p");
  if (expired) {
    expires.className = "expired-label";
    expires.textContent = "EXPIRED " + c.expires;
  } else {
    expires.textContent = "Expires: " + c.expires;
  }

  card.appendChild(discount);
  card.appendChild(store);
  card.appendChild(deal);
  card.appendChild(expires);

  if (c.code) {
    let code = document.createElement("span");
    code.className = "code";
    code.textContent = c.code;
    card.appendChild(code);

    let copyBtn = document.createElement("button");
    copyBtn.textContent = "Copy";
    copyBtn.onclick = function () {
      copyCodeText(c.code, copyBtn);
    };
    card.appendChild(copyBtn);
  } else {
    let noCode = document.createElement("p");
    noCode.textContent = "No code needed";
    card.appendChild(noCode);
  }

  card.appendChild(document.createElement("br"));
  card.appendChild(makeSaveButton({ id: c.id, type: "coupon", data: c }));

  // New feature: only the person who posted a coupon can unpin it
  if (c.postedBy === currentUser) {
    let deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "Unpin";
    deleteBtn.onclick = function () {
      deleteCoupon(c.id);
    };
    card.appendChild(deleteBtn);
  }

  let postedBy = document.createElement("p");
  postedBy.className = "posted-by";
  postedBy.textContent = "Pinned by " + (c.postedBy === currentUser ? "you" : c.postedBy);
  card.appendChild(postedBy);

  return card;
}

// One live deal from CheapShark (or a deal saved in the wallet)
function createDealCard(d) {
  let card = document.createElement("div");
  card.className = "api-card";
  let dealUrl = CHEAPSHARK + "/redirect?dealID=" + encodeURIComponent(d.dealID);

  // Game cover art (removed if it fails to load)
  if (d.thumb) {
    let img = document.createElement("img");
    img.className = "deal-thumb";
    img.src = d.thumb;
    img.alt = d.title;
    img.onerror = function () {
      img.remove();
    };
    card.appendChild(img);
  }

  let store = document.createElement("span");
  store.className = "store-tag";
  store.textContent = d.storeName;

  let discount = document.createElement("p");
  discount.className = "discount";
  discount.textContent = Math.round(Number(d.savings)) + "% OFF";

  let title = document.createElement("h3");
  title.textContent = d.title;

  // Sale price, then the normal price crossed out
  let priceInfo = document.createElement("p");
  let salePrice = Number(d.salePrice);
  priceInfo.textContent = salePrice === 0 ? "FREE " : "Now $" + salePrice.toFixed(2) + " ";
  let wasPrice = document.createElement("s");
  wasPrice.textContent = "$" + Number(d.normalPrice).toFixed(2);
  priceInfo.appendChild(wasPrice);

  // Opens the real store page (CheapShark asks sites to use its redirect link)
  let dealLink = document.createElement("a");
  dealLink.className = "deal-link";
  dealLink.href = dealUrl;
  dealLink.target = "_blank";
  dealLink.rel = "noopener noreferrer";
  dealLink.textContent = "Get Deal ↗";

  let copyBtn = document.createElement("button");
  copyBtn.textContent = "Copy link";
  copyBtn.onclick = function () {
    copyCodeText(dealUrl, copyBtn);
  };

  card.appendChild(store);
  card.appendChild(discount);
  card.appendChild(title);
  card.appendChild(priceInfo);
  card.appendChild(dealLink);
  card.appendChild(copyBtn);
  card.appendChild(makeSaveButton({ id: "deal-" + d.dealID, type: "deal", data: d }));

  return card;
}

// Shows a message plaque inside a board (empty results, errors...)
function showBoardMessage(container, text) {
  container.innerHTML = "";
  let plaque = document.createElement("div");
  plaque.className = "board-plaque";
  let p = document.createElement("p");
  p.textContent = text;
  plaque.appendChild(p);
  container.appendChild(plaque);
}

// Inline "Copied!" button feedback instead of an alert popup
function copyCodeText(codeText, btnElement) {
  navigator.clipboard.writeText(codeText);
  if (btnElement) {
    let originalText = btnElement.textContent;
    btnElement.textContent = "Copied!";
    btnElement.style.backgroundColor = "#12304A";
    setTimeout(function () {
      btnElement.textContent = originalText;
      btnElement.style.backgroundColor = "";
    }, 1500);
  }
}

/* =========================================
   COMMUNITY BOARD (Browse Coupons page, and preview on Home)
   ========================================= */
function showCoupons() {
  let list = document.getElementById("coupon-list");
  let searchBox = document.getElementById("search");
  let search = searchBox ? searchBox.value.toLowerCase() : "";
  let hideBox = document.getElementById("hide-expired");
  let hideExpired = hideBox ? hideBox.checked : false;
  let mineBox = document.getElementById("only-mine");
  let onlyMine = mineBox ? mineBox.checked : false;
  let limit = Number(list.dataset.limit) || 0; // Home page shows only a few

  list.innerHTML = "";
  let shown = 0;

  for (let i = 0; i < coupons.length; i++) {
    let c = coupons[i];
    if (hideExpired && isExpired(c.expires)) continue;
    if (onlyMine && c.postedBy !== currentUser) continue;

    let text = (c.store + " " + c.deal + " " + c.discount + " " + c.code).toLowerCase();
    if (!text.includes(search)) continue;

    list.appendChild(createCouponCard(c));
    shown++;
    if (limit && shown >= limit) break;
  }

  if (shown === 0) {
    showBoardMessage(
      list,
      search || onlyMine ? "No community coupons match." : "No coupons on the board yet. Be the first to pin one!"
    );
  }
}

function deleteCoupon(id) {
  let c = coupons.find((x) => x.id === id);
  if (c && confirm("Unpin the " + c.store + " coupon?")) {
    coupons = coupons.filter((x) => x.id !== id);
    saveCoupons();
    showCoupons();
  }
}

/* =========================================
   POST A COUPON page
   ========================================= */
function addCoupon() {
  let store = document.getElementById("store").value.trim();
  let discount = document.getElementById("discount").value.trim();
  let deal = document.getElementById("deal").value.trim();
  let expires = document.getElementById("expires").value;
  let code = document.getElementById("code").value.trim().toUpperCase();
  let message = document.getElementById("form-message");

  if (store === "" || discount === "" || deal === "") {
    message.className = "error";
    message.textContent = "Please fill in the store, discount, and deal.";
  } else if (expires === "") {
    message.className = "error";
    message.textContent = "Please pick an expiration date.";
  } else if (isExpired(expires)) {
    message.className = "error";
    message.textContent = "The expiration date can't be in the past.";
  } else {
    let newCoupon = {
      id: "c" + Date.now(),
      store: store,
      discount: discount,
      deal: deal,
      expires: expires,
      code: code,
      postedBy: currentUser
    };
    coupons.unshift(newCoupon);
    saveCoupons();

    message.className = "success";
    message.innerHTML = "";
    message.appendChild(document.createTextNode("Your coupon for " + store + " was pinned to the board! "));
    let link = document.createElement("a");
    link.href = "coupons.html";
    link.textContent = "See it on the board →";
    message.appendChild(link);

    ["store", "discount", "deal", "expires", "code"].forEach(function (id) {
      document.getElementById(id).value = "";
    });
  }
}

/* =========================================
   LIVE DEALS (Latest Deals page, and preview on Home)
   ========================================= */
async function loadApiDeals(searchTerm) {
  let container = document.getElementById("apiDeals");
  let size = Number(container.dataset.limit) || 12;
  container.innerHTML = '<div class="board-plaque"><p>Loading deals...</p></div>';

  let term = (searchTerm || "").trim();
  let dealUrl = CHEAPSHARK + "/api/1.0/deals?pageSize=" + size + "&sortBy=Deal%20Rating&onSale=1";
  if (term !== "") {
    dealUrl += "&title=" + encodeURIComponent(term);
  }

  try {
    let [storeResponse, dealResponse] = await Promise.all([
      fetch(CHEAPSHARK + "/api/1.0/stores"),
      fetch(dealUrl)
    ]);
    if (!storeResponse.ok || !dealResponse.ok) {
      throw new Error("API error: " + storeResponse.status + " / " + dealResponse.status);
    }

    let stores = await storeResponse.json();
    let deals = await dealResponse.json();

    // Lookup table: storeID -> store name
    let storeNames = {};
    stores.forEach(function (s) {
      storeNames[s.storeID] = s.storeName;
    });

    container.innerHTML = "";
    deals.forEach(function (item) {
      container.appendChild(
        createDealCard({
          dealID: item.dealID,
          title: item.title,
          storeName: storeNames[item.storeID] || "Store",
          savings: item.savings,
          salePrice: item.salePrice,
          normalPrice: item.normalPrice,
          thumb: item.thumb
        })
      );
    });

    if (deals.length === 0) {
      showBoardMessage(container, term ? "No live deals match that search." : "No deals available.");
    }
  } catch (error) {
    console.error("Deals Error:", error);
    showBoardMessage(container, "Unable to load deals right now.");
  }
}

/* =========================================
   MY WALLET page
   ========================================= */
function showWallet() {
  let items = getWallet();
  let couponBox = document.getElementById("wallet-coupons");
  let dealBox = document.getElementById("wallet-deals");
  couponBox.innerHTML = "";
  dealBox.innerHTML = "";

  items.forEach(function (item) {
    if (item.type === "coupon") couponBox.appendChild(createCouponCard(item.data));
    else dealBox.appendChild(createDealCard(item.data));
  });

  if (!couponBox.children.length) showBoardMessage(couponBox, "No saved coupons yet. Click ☆ Save on any coupon.");
  if (!dealBox.children.length) showBoardMessage(dealBox, "No saved deals yet. Click ☆ Save on any live deal.");
}

/* =========================================
   START UP: only run what this page has
   ========================================= */
currentUser = requireLogin();

if (currentUser) {
  loadCoupons();

  // Highlight the current page in the menu
  let page = window.location.pathname.split("/").pop() || "home.html";
  document.querySelectorAll("nav a").forEach(function (link) {
    if (link.getAttribute("href") === page) link.classList.add("active-link");
  });

  // Home page greeting
  let nameSpot = document.getElementById("welcome-name");
  if (nameSpot) nameSpot.textContent = currentUser;

  // Community board (Browse Coupons, Home preview)
  if (document.getElementById("coupon-list")) {
    showCoupons();
    ["search", "hide-expired", "only-mine"].forEach(function (id) {
      let el = document.getElementById(id);
      if (el) el.addEventListener(el.type === "checkbox" ? "change" : "input", showCoupons);
    });
  }

  // Live deals (Latest Deals, Home preview)
  if (document.getElementById("apiDeals")) {
    loadApiDeals();
    let dealSearch = document.getElementById("deal-search");
    if (dealSearch) {
      // Waits 400 ms after the last key so we don't send a request on every key
      let dealSearchTimer = null;
      dealSearch.addEventListener("input", function () {
        clearTimeout(dealSearchTimer);
        let term = this.value;
        dealSearchTimer = setTimeout(function () {
          loadApiDeals(term);
        }, 400);
      });
    }
  }

  // Post a Coupon form
  if (document.getElementById("post-btn")) {
    document.getElementById("post-btn").onclick = addCoupon;
  }

  // My Wallet
  if (document.getElementById("wallet-coupons")) {
    showWallet();
  }
}
