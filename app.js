// COOKIE

function setCookie(name, value, days = 1) {
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Strict`;
}

function getCookie(name) {
  const cookies = document.cookie.split("; ");
  for (const cookie of cookies) {
    const [key, val] = cookie.split("=");
    if (key === name) return decodeURIComponent(val || "");
  }
  return "";
}

function deleteCookie(name) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

//TOKEN 
function getAccessToken() {
  return getCookie("story_access_token");
}
function setTokens(access, refresh) {
  if (access) setCookie("story_access_token", access, 1);
  if (refresh) setCookie("story_refresh_token", refresh, 7);
}
function clearTokens() {
  deleteCookie("story_access_token");
  deleteCookie("story_refresh_token");
  deleteCookie("story_user");
}
function getUser() {
  try {
    const val = getCookie("story_user");
    return val ? JSON.parse(val) : null;
  } catch {
    return null;
  }
}
function setUser(u) {
  setCookie("story_user", JSON.stringify(u), 1);
}
function clearUser() {
  deleteCookie("story_user");
}

// VALIDATION 
const regexData = {
  name_en: /^[A-Za-z]{2,30}(?:[ -][A-Za-z]{2,30})?$/,
  name_ka: /^[ა-ჰ]{2,30}(?:[ -][ა-ჰ]{2,30})?$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  password: /^.{8,64}$/,
  phoneGE: /^\+995[57]\d{8}$/,
  age: /^(?:1[01]\d|120|[1-9]?\d)$/,
  zipcode: /^\d{4,6}$/,
  address: /^.{5,120}$/,
  url: /^(https?:\/\/)([\w-]+\.)+[\w-]+(\/[\w\-./?%&=]*)?$/,
};

function isValid(value, regex) {
  return regex.test(String(value || "").trim());
}

function isValidName(val) {
  const v = String(val || "").trim();
  return regexData.name_en.test(v) || regexData.name_ka.test(v);
}

function setFormMessage(el, msg, type = "error") {
  if (!el) return;
  el.textContent = msg;
  el.className = `authMessage ${type === "success" ? "success" : "error"}`;
}

function normalize(val) {
  return String(val || "").trim();
}

// 
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(n) {
  return "$" + (Number(n) || 0).toLocaleString("en-US");
}

function stars(r) {
  const full = Math.round(Number(r) || 0);
  let s = "";
  for (let i = 1; i <= 5; i++) s += i <= full ? "★" : "☆";
  return `<span class="stars">${s}</span>`;
}

function showToast(message, type = "info") {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// CONFIRM 
function showConfirm(message, title = "Confirmation") {
  return new Promise((resolve) => {
    const existing = document.querySelector(".confirmBackdrop");
    if (existing) existing.remove();

    const backdrop = document.createElement("div");
    backdrop.className = "confirmBackdrop";
    backdrop.innerHTML = `
      <div class="confirmModal">
        <div class="confirmIcon">⚠️</div>
        <div class="confirmTitle">${title}</div>
        <div class="confirmMessage">${message}</div>
        <div class="confirmButtons">
          <button class="btn ghost confirmCancel">Cancel</button>
          <button class="btn gold confirmOk">Confirm</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    setTimeout(() => backdrop.classList.add("show"), 10);

    const closeModal = (result) => {
      backdrop.classList.remove("show");
      setTimeout(() => backdrop.remove(), 300);
      resolve(result);
    };

    backdrop.querySelector(".confirmCancel").addEventListener("click", () => closeModal(false));
    backdrop.querySelector(".confirmOk").addEventListener("click", () => closeModal(true));
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(false);
    });
  });
}

//DOM ELEMENTS 
const page = document.body.getAttribute("data-page");
const appEl = document.getElementById("app");
const sidebarEl = document.getElementById("sidebar");
const cartBadgeEl = document.getElementById("cartBadge");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const authBtn = document.getElementById("authBtn");
const userNameEl = document.getElementById("userName");

// PAGINATION STATE 
let currentPage = 1;
let totalPages = 1;
let totalProducts = 0;

//  AUTH UI 
function updateUserUI() {
  const u = getUser();
  if (userNameEl) {
    userNameEl.textContent = u?.firstName || "";
  }
}

function handleAuthClick() {
  if (getAccessToken()) {
    window.location.href = "profile.html";
  } else {
    window.location.href = "auth.html";
  }
}

if (authBtn) authBtn.addEventListener("click", handleAuthClick);

// AUTH PAGE 
function setupAuthPage() {
  const signinForm = document.getElementById("signinForm");
  const signupForm = document.getElementById("signupForm");
  const recoveryForm = document.getElementById("recoveryForm");
  const authTabs = document.querySelectorAll(".authTab");
  const signinMessage = document.getElementById("signinMessage");
  const signupMessage = document.getElementById("signupMessage");
  const recoveryMessage = document.getElementById("recoveryMessage");

  if (!signinForm || !signupForm) return;

  const allForms = { signin: signinForm, signup: signupForm, recovery: recoveryForm };

  authTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      authTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const tabName = tab.getAttribute("data-tab");
      Object.entries(allForms).forEach(([key, form]) => {
        if (form) {
          if (key === tabName) form.classList.remove("hidden");
          else form.classList.add("hidden");
        }
      });
    });
  });

  // Sign In
  signinForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    signinMessage.textContent = "";

    const email = document.getElementById("signinEmail").value.trim();
    const password = document.getElementById("signinPassword").value;

    if (!email || !password) {
      setFormMessage(signinMessage, "Fill all fields");
      return;
    }

    if (!isValid(email, regexData.email)) {
      setFormMessage(signinMessage, "Invalid email format");
      return;
    }

    try {
      signinMessage.textContent = "Loading...";

      const res = await fetch("https://api.everrest.educata.dev/auth/sign_in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      

      if (!res.ok) {
        throw new Error(data.message || "Login failed");
      }

      setTokens(data.access_token, data.refresh_token);
      
      // მომხმარებლის ინფო ჩატვირთვა
      try {
        const userRes = await fetch("https://api.everrest.educata.dev/auth", {
          headers: { Authorization: `Bearer ${data.access_token}` },
        });
        if (userRes.ok) {
          const userData = await userRes.json();
          setUser({ email: userData.email, firstName: userData.firstName });
        } else {
          setUser({ email, firstName: email.split("@")[0] });
        }
      } catch {
        setUser({ email, firstName: email.split("@")[0] });
      }

      signinMessage.textContent = "Signed in successfully! ✅";
      signinMessage.className = "authMessage success";

      setTimeout(() => {
        window.location.href = "index.html";
      }, 1000);
    } catch (e) {
      signinMessage.textContent = e.message;
      signinMessage.className = "authMessage error";
    }
  });

  // Sign Up
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    signupMessage.textContent = "";

    const firstName = document.getElementById("signupFirstName").value.trim();
    const lastName = document.getElementById("signupLastName").value.trim();
    const age = Number(document.getElementById("signupAge").value);
    const gender = document.getElementById("signupGender").value;
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const phone = document.getElementById("signupPhone").value.trim();
    const address = document.getElementById("signupAddress").value.trim();
    const zipcode = document.getElementById("signupZipcode").value.trim();
    const avatar = document.getElementById("signupAvatar").value.trim() || "https://i.imgur.com/IBhCeeP.jpg";

    if (!firstName || !lastName || !age || !gender || !email || !password || !phone || !address || !zipcode) {
      setFormMessage(signupMessage, "Fill all fields");
      return;
    }

    // Detailed validation
    if (!isValidName(firstName)) {
      setFormMessage(signupMessage, "Invalid first name (2-30 chars, Georgian or Latin)");
      return;
    }
    if (!isValidName(lastName)) {
      setFormMessage(signupMessage, "Invalid last name (2-30 chars, Georgian or Latin)");
      return;
    }
    if (!isValid(age, regexData.age)) {
      setFormMessage(signupMessage, "Age must be 1-120");
      return;
    }
    if (!isValid(email, regexData.email)) {
      setFormMessage(signupMessage, "Invalid email format");
      return;
    }
    if (!isValid(password, regexData.password)) {
      setFormMessage(signupMessage, "Password must be at least 8 characters");
      return;
    }
    if (!isValid(phone, regexData.phoneGE)) {
      setFormMessage(signupMessage, "Phone format: +9955XXXXXXXX or +9957XXXXXXXX");
      return;
    }
    if (!isValid(address, regexData.address)) {
      setFormMessage(signupMessage, "Address must be 5-120 characters");
      return;
    }
    if (!isValid(zipcode, regexData.zipcode)) {
      setFormMessage(signupMessage, "Zip code must be 4-6 digits");
      return;
    }
    if (avatar && avatar !== "https://i.imgur.com/IBhCeeP.jpg" && !isValid(avatar, regexData.url)) {
      setFormMessage(signupMessage, "Invalid avatar URL");
      return;
    }

    try {
      signupMessage.textContent = "Loading...";

      const res = await fetch("https://api.everrest.educata.dev/auth/sign_up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, age, email, password, address, phone, zipcode, avatar, gender }),
      });

      const data = await res.json();
      

      if (!res.ok) {
        throw new Error(data.message || "Registration failed");
      }

      signupMessage.textContent = "Registered successfully! ✅";
      signupMessage.className = "authMessage success";

      setTimeout(() => {
        document.querySelector('.authTab[data-tab="signin"]')?.click();
        document.getElementById("signinEmail").value = email;
      }, 1500);
    } catch (e) {
      signupMessage.textContent = e.message;
      signupMessage.className = "authMessage error";
    }
  });

  // Recovery
  if (recoveryForm) {
    recoveryForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      recoveryMessage.textContent = "";

      const email = document.getElementById("recoveryEmail").value.trim();

      if (!email) {
        setFormMessage(recoveryMessage, "Please enter your email");
        return;
      }

      if (!isValid(email, regexData.email)) {
        setFormMessage(recoveryMessage, "Invalid email format");
        return;
      }

      try {
        recoveryMessage.textContent = "Sending...";
        recoveryMessage.className = "authMessage";

        const res = await fetch("https://api.everrest.educata.dev/auth/recovery", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Recovery failed");
        }

        setFormMessage(recoveryMessage, data.message || "Recovery link sent! ✅", "success");
      } catch (e) {
        recoveryMessage.textContent = e.message;
        recoveryMessage.className = "authMessage error";
      }
    });
  }
}

//  CART
async function updateCartBadge() {
  if (!cartBadgeEl) return;

  if (!getAccessToken()) {
    cartBadgeEl.textContent = "0";
    return;
  }

  try {
    const res = await fetch("https://api.everrest.educata.dev/shop/cart", {
      headers: { Authorization: `Bearer ${getAccessToken()}` },
    });

    if (!res.ok) {
      cartBadgeEl.textContent = "0";
      return;
    }

    const cart = await res.json();
    cartBadgeEl.textContent = String(cart?.total?.quantity || 0);
  } catch {
    cartBadgeEl.textContent = "0";
  }
}

// ADD TO CART 
async function addToCart(productId, qty = 1) {
  if (!getAccessToken()) {
    showToast("Sign in to use the cart 🔐", "info");
    setTimeout(() => {
      window.location.href = "auth.html";
    }, 1500);
    return;
  }

  try {
    // პროდუქტის მარაგი 
    const prodRes = await fetch(`https://api.everrest.educata.dev/shop/products/id/${productId}`);
    const product = await prodRes.json();
    const stock = Number(product?.stock || 0);

    if (stock === 0) {
      showToast("Product is out of stock ❌", "error");
      return;
    }

    //  Cart 
    const cartRes = await fetch("https://api.everrest.educata.dev/shop/cart", {
      headers: { Authorization: `Bearer ${getAccessToken()}` },
    });
    
    let existingQty = 0;
    let cartExists = false;
    
    if (cartRes.ok) {
      const cart = await cartRes.json();
      cartExists = true;
      const existingItem = cart.products?.find(p => p.productId === productId);
      if (existingItem) {
        existingQty = existingItem.quantity || 0;
      }
    }

    //PATCH ან POST
    const newQty = existingQty + qty;
    if (newQty > stock) {
      showToast(`Only ${stock} left in stock ⚠️`, "error");
      return;
    }

    if (cartExists) {
      // Cart არსებობს - PATCH
      const res = await fetch("https://api.everrest.educata.dev/shop/cart/product", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getAccessToken()}`,
        },
        body: JSON.stringify({ id: productId, quantity: newQty }),
      });

      if (res.ok) {
        await updateCartBadge();
        showToast("Added to cart ✅", "success");
      } else {
        const err = await res.json();
        showToast(err.message || "Error", "error");
      }
    } else {
      // Cart არ არსებობს - POST
      const res = await fetch("https://api.everrest.educata.dev/shop/cart/product", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getAccessToken()}`,
        },
        body: JSON.stringify({ id: productId, quantity: qty }),
      });

      if (res.ok) {
        await updateCartBadge();
        showToast("Added to cart ✅", "success");
      } else {
        const err = await res.json();
        showToast(err.message || "Error", "error");
      }
    }
  } catch (e) {
    console.error("addToCart error:", e);
    showToast("Error: " + e.message, "error");
  }
}

//  SEARCH 
if (searchBtn) {
  searchBtn.addEventListener("click", () => {
    const q = searchInput?.value?.trim() || "";
    window.location.href = `index.html?q=${encodeURIComponent(q)}`;
  });
}
if (searchInput) {
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const q = searchInput.value.trim();
      window.location.href = `index.html?q=${encodeURIComponent(q)}`;
    }
  });
}

//  HOME PAGE 
async function renderHome() {
  if (!appEl) return;
  const PAGE_SIZE = 8;


  // URL პარამეტრები
  const params = new URLSearchParams(window.location.search);
  const searchQuery = params.get("q") || "";
  const pageParam = Number(params.get("page")) || 1;
  const catParam = params.get("cat") || "";
  const brandParam = params.get("brand") || "";
  const minPriceParam = Number(params.get("minPrice")) || 0;
  const maxPriceParam = Number(params.get("maxPrice")) || 999999;
  const ratingParam = Number(params.get("rating")) || 0;

  currentPage = pageParam;

  if (searchInput && searchQuery) {
    searchInput.value = searchQuery;
  }

  // Sidebar
  await renderSidebar();

  try {
    // პროდუქტების ჩატვირთვა 
    let url = `https://api.everrest.educata.dev/shop/products/all?page_index=${currentPage}&page_size=${PAGE_SIZE}`;

    
    if (searchQuery) {
      url = `https://api.everrest.educata.dev/shop/products/search?page_index=${currentPage}&page_size=${PAGE_SIZE}&keywords=${encodeURIComponent(searchQuery)}`;
    } else if (catParam) {
      url = `https://api.everrest.educata.dev/shop/products/category/${catParam}?page_index=${currentPage}&page_size=${PAGE_SIZE}`;

    } else if (brandParam) {
      url = `https://api.everrest.educata.dev/shop/products/brand/${brandParam}?page_index=${currentPage}&page_size=${PAGE_SIZE}`;

    }

    
    const res = await fetch(url);
    const data = await res.json();

    // API 
    let products = data.products || [];
    
    // პაგინაციისთვის
    const apiTotal = data.total || products.length;
    const apiLimit = data.limit || PAGE_SIZE;

    
    // კლიენტის მხარეს ფილტრაცია 
    if (minPriceParam > 0 || maxPriceParam < 999999 || ratingParam > 0) {
      products = products.filter((p) => {
        const price = p.price?.current || 0;
        const rating = p.rating || 0;
        
        if (price < minPriceParam) return false;
        if (price > maxPriceParam) return false;
        if (rating < ratingParam) return false;
        
        return true;
      });
    }

    // პაგინაცია API-დან
    totalProducts = apiTotal;
    totalPages = Math.ceil(totalProducts / apiLimit);
    
    if (totalPages < 1) totalPages = 1;
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    if (!products.length) {
      appEl.innerHTML = `<div style="text-align:center; padding:30px; color:var(--muted);">No products found.</div>`;
      return;
    }

    //პაგინაციაა
    let paginationHtml = "";
    if (totalPages > 1) {
      paginationHtml = `
        <div class="pagination">
          <button class="btn ghost paginationBtn" id="prevPage" ${currentPage <= 1 ? "disabled" : ""}>← Previous</button>
          <span class="paginationInfo">Page ${currentPage} / ${totalPages}</span>
          <button class="btn ghost paginationBtn" id="nextPage" ${currentPage >= totalPages ? "disabled" : ""}>Next →</button>
        </div>
      `;
    }

    appEl.innerHTML = `
      <div class="grid">
        ${products.map((p) => {
          const id = p._id || p.id;
          const img = p.thumbnail || (p.images && p.images.length > 0 ? p.images[0] : "") || "";
          const price = p.price?.current || 0;
          const oldPrice = p.price?.beforeDiscount || 0;
          const rating = p.rating || 0;
          const stock = p.stock || 0;
          const outOfStock = stock <= 0;

          return `
            <div class="card ${outOfStock ? "out-of-stock" : ""}">
              <div class="cardImg ${outOfStock ? "outOfStock" : ""}" data-open="${escapeHtml(id)}" style="cursor:pointer; position:relative;">
               ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(p.title)}" referrerpolicy="no-referrer" onerror="this.src='https://placehold.co/300x200/f8f9fb/999?text=No+Image'">` : `<div style="color:var(--muted)">No image</div>`}
                ${outOfStock ? '<div class="outOfStockBadge">OUT OF STOCK</div>' : ""}
              </div>
              <div class="cardName" data-open="${escapeHtml(id)}" style="cursor:pointer">${escapeHtml(p.title)}</div>
              <div class="cardMeta">
                <div>${stars(rating)} ${rating.toFixed(1)}</div>
                <div style="color:${outOfStock ? "red" : "var(--muted)"}">Stock: ${stock}</div>
              </div>
              <div class="priceRow">
                <div class="price">${money(price)}</div>
                ${oldPrice > price ? `<div class="oldPrice">${money(oldPrice)}</div>` : ""}
              </div>
              <button class="btn gold" data-add="${escapeHtml(id)}" ${outOfStock ? "disabled" : ""}>
                ${outOfStock ? "Out of Stock" : "Add to Cart 🛒"}
              </button>
            </div>
          `;
        }).join("")}
      </div>
      ${paginationHtml}
    `;

    
    appEl.querySelectorAll("[data-open]").forEach((el) => {
      el.addEventListener("click", () => {
        window.location.href = `product.html?id=${el.getAttribute("data-open")}`;
      });
    });

    appEl.querySelectorAll("[data-add]:not([disabled])").forEach((el) => {
      el.addEventListener("click", () => {
        addToCart(el.getAttribute("data-add"), 1);
      });
    });

    // პაგინაციის ღილაკები
    document.getElementById("prevPage")?.addEventListener("click", () => {
      if (currentPage > 1) {
        const newParams = new URLSearchParams(window.location.search);
        newParams.set("page", currentPage - 1);
        window.location.search = newParams.toString();
      }
    });

    document.getElementById("nextPage")?.addEventListener("click", () => {
      if (currentPage < totalPages) {
        const newParams = new URLSearchParams(window.location.search);
        newParams.set("page", currentPage + 1);
        window.location.search = newParams.toString();
      }
    });

  } catch (e) {
    console.error("Error:", e);
    appEl.innerHTML = `
      <div style="text-align:center; padding:50px;">
        <div style="font-size:60px;">⚠️</div>
        <p style="color:var(--gold); font-size:18px; margin:15px 0;">Could not load products</p>
        <p style="color:var(--muted);">Please check your connection and try again.</p>
        <div style="display:flex; gap:10px; justify-content:center; margin-top:20px;">
          <button class="btn gold" onclick="window.location.reload();" style="max-width:200px;">Retry 🔄</button>
        </div>
      </div>
    `;
  }
}

// SIDEBAR 
async function renderSidebar() {
  if (!sidebarEl) return;

  // URL პარამეტრები
  const params = new URLSearchParams(window.location.search);
  const currentCat = params.get("cat") || "";
  const currentBrand = params.get("brand") || "";
  const currentMinPrice = params.get("minPrice") || "";
  const currentMaxPrice = params.get("maxPrice") || "";
  const currentRating = params.get("rating") || "0";

  try {
    // Categories 
    const catRes = await fetch("https://api.everrest.educata.dev/shop/products/categories");
    const categories = await catRes.json();

    // ბრენდები 
    const brandRes = await fetch("https://api.everrest.educata.dev/shop/products/brands");
    const brands = await brandRes.json();

    sidebarEl.innerHTML = `
      <!-- Category -->
      <div class="filterSection">
        <div class="filterHeader" data-toggle="catList">
          <span>Category</span>
          <span class="arrow">►</span>
        </div>
        <div class="filterBody collapsed" id="catList">
          <label class="filterRow">
            <input type="radio" name="cat" value="" ${!currentCat ? "checked" : ""}>
            <span>All</span>
          </label>
          ${categories.map((c) => `
            <label class="filterRow">
              <input type="radio" name="cat" value="${escapeHtml(c.id)}" ${currentCat === String(c.id) ? "checked" : ""}>
              <span>${escapeHtml(c.name)}</span>
            </label>
          `).join("")}
        </div>
      </div>

      <!-- Brand -->
      <div class="filterSection">
        <div class="filterHeader" data-toggle="brandList">
          <span>Brand</span>
          <span class="arrow">►</span>
        </div>
        <div class="filterBody collapsed" id="brandList">
          <label class="filterRow">
            <input type="radio" name="brand" value="" ${!currentBrand ? "checked" : ""}>
            <span>All</span>
          </label>
          ${brands.map((b) => `
            <label class="filterRow">
              <input type="radio" name="brand" value="${escapeHtml(b)}" ${currentBrand === b ? "checked" : ""}>
              <span>${escapeHtml(b)}</span>
            </label>
          `).join("")}
        </div>
      </div>

      <!-- Price -->
      <div class="filterSection">
        <div class="filterHeader" data-toggle="priceList">
          <span>Price</span>
          <span class="arrow">►</span>
        </div>
        <div class="filterBody collapsed" id="priceList">
          <div class="priceInputs">
            <input type="number" id="minPriceInput" placeholder="Min" value="${escapeHtml(currentMinPrice)}" min="0">
            <span>-</span>
            <input type="number" id="maxPriceInput" placeholder="Max" value="${escapeHtml(currentMaxPrice)}" min="0">
          </div>
        </div>
      </div>

      <!-- Rating -->
      <div class="filterSection">
        <div class="filterHeader" data-toggle="ratingList">
          <span>Rating</span>
          <span class="arrow">►</span>
        </div>
        <div class="filterBody collapsed" id="ratingList">
          <label class="filterRow">
            <input type="radio" name="rating" value="0" ${currentRating === "0" ? "checked" : ""}>
            <span>Any</span>
          </label>
          <label class="filterRow">
            <input type="radio" name="rating" value="3" ${currentRating === "3" ? "checked" : ""}>
            <span>3★ & above</span>
          </label>
          <label class="filterRow">
            <input type="radio" name="rating" value="4" ${currentRating === "4" ? "checked" : ""}>
            <span>4★ & above</span>
          </label>
        </div>
      </div>

      <button class="btn gold" id="applyFilters" style="margin-top:12px;">Apply Filters</button>
      <button class="btn ghost" id="clearFilters" style="margin-top:6px;">Clear</button>
    `;

    // ჩამოსაშლელი FILTERS
    document.querySelectorAll(".filterHeader").forEach((header) => {
      header.addEventListener("click", () => {
        const targetId = header.getAttribute("data-toggle");
        const body = document.getElementById(targetId);
        const arrow = header.querySelector(".arrow");
        
        body.classList.toggle("collapsed");
        arrow.textContent = body.classList.contains("collapsed") ? "►" : "▼";
      });
    });

    // კატეგორიის არჩევა - მაშინვე გადასვლა
    document.querySelectorAll('input[name="cat"]').forEach((input) => {
      input.addEventListener("change", () => {
        const catId = input.value;
        if (catId) {
          window.location.href = `index.html?cat=${catId}`;
        } else {
          window.location.href = "index.html";
        }
      });
    });

    // ბრენდის არჩევა - მაშინვე გადასვლა
    document.querySelectorAll('input[name="brand"]').forEach((input) => {
      input.addEventListener("change", () => {
        const brand = input.value;
        if (brand) {
          window.location.href = `index.html?brand=${brand}`;
        } else {
          window.location.href = "index.html";
        }
      });
    });

    // ფილტრაციის ღილაკი (Price, Rating)
    document.getElementById("applyFilters")?.addEventListener("click", () => {
      const params = new URLSearchParams(window.location.search);
      
      const minPrice = document.getElementById("minPriceInput")?.value;
      const maxPrice = document.getElementById("maxPriceInput")?.value;
      const rating = document.querySelector('input[name="rating"]:checked')?.value;

      if (minPrice) params.set("minPrice", minPrice);
      else params.delete("minPrice");
      
      if (maxPrice) params.set("maxPrice", maxPrice);
      else params.delete("maxPrice");
      
      if (rating && rating !== "0") params.set("rating", rating);
      else params.delete("rating");

      params.delete("page"); 
      window.location.search = params.toString();
    });

    // გასუფთავება
    document.getElementById("clearFilters")?.addEventListener("click", () => {
      window.location.href = "index.html";
    });

  } catch (e) {
    sidebarEl.innerHTML = `<div style="color:var(--muted)">Filters could not be loaded</div>`;
  }
}

// PRODUCT DETAIL 
async function renderProductDetail() {
  if (!appEl) return;

  const params = new URLSearchParams(window.location.search);
  const productId = params.get("id");

  if (!productId) {
    appEl.innerHTML = `<div class="pageTitle">Product not found</div>`;
    return;
  }

  if (sidebarEl) {
    sidebarEl.innerHTML = `
      <a class="btn ghost" href="index.html">← Home</a>
      <a class="btn gold" href="cart.html" style="margin-top:10px;">Cart 🧺</a>
    `;
  }

  try {
    // პროდუქტის ჩატვირთვა 
    const res = await fetch(`https://api.everrest.educata.dev/shop/products/id/${productId}`);
    const p = await res.json();

    const price = p.price?.current || 0;
    const oldPrice = p.price?.beforeDiscount || 0;
    const stock = p.stock || 0;
    const rating = p.rating || 0;
    const outOfStock = stock === 0;
    const reviews = p.reviews || [];
    const ratings = p.ratings || [];
    const reviewCount = reviews.length + ratings.length;
    
    const issueDate = p.issueDate ? new Date(p.issueDate).toLocaleDateString("ka-GE") : "-";

    // რეიტინგების ავტორების ჩატვირთვა /auth/all
    const userCache = {};
    const userIds = ratings
      .map(r => (typeof r === "object" && r !== null) ? (r.userId || r.user_id || r._id) : null)
      .filter(Boolean);
    
    if (userIds.length > 0) {
      try {
        const headers = {};
        const token = getAccessToken();
        if (token) headers.Authorization = `Bearer ${token}`;
        
        const needed = new Set(userIds);
        let pageIdx = 1;
        let hasMore = true;

        while (hasMore && needed.size > Object.keys(userCache).length) {
          const allRes = await fetch(`https://api.everrest.educata.dev/auth/all?page_index=${pageIdx}&page_size=50`, { headers });
          if (!allRes.ok) break;
          
          const allData = await allRes.json();
          const users = allData.users || [];
          const total = allData.total || 0;
          
          for (const u of users) {
            if (needed.has(u._id)) {
              userCache[u._id] = u;
            }
          }

          // All ნაპოვნია ან გვერდები ამოიწურა
          if (Object.keys(userCache).length >= needed.size) break;
          if (pageIdx * 50 >= total) break;
          pageIdx++;
        }
      } catch (e) {
        console.warn("Failed to fetch users:", e);
      }
    }

    // ფოტოების მასივი 
    let images = [];
    if (p.thumbnail) images.push(p.thumbnail);
    if (p.images && Array.isArray(p.images)) {
      images = images.concat(p.images.filter(img => img && img.trim() !== ""));
    }
    // თუ არცერთი ფოტო არ არის, დავამატოთ placeholder
    if (images.length === 0) {
      images = ["https://placehold.co/400x300/f8f9fb/999?text=No+Image"];
    }


    appEl.innerHTML = `
      <div class="pageTitle"></div>
      <div class="detailWrap">
        <div class="gallery">
          <div class="bigImg ${outOfStock ? "outOfStock" : ""}">
            <img id="bigImg" src="${escapeHtml(images[0] || "")}" alt="${escapeHtml(p.title)}" referrerpolicy="no-referrer" onerror="this.src='https://placehold.co/400x300/f8f9fb/999?text=No+Image'; this.onerror=null;">
            ${outOfStock ? '<div class="outOfStockBadge">OUT OF STOCK</div>' : ""}
          </div>
          <div class="thumbs">
            ${images.map((img, i) => `
              <div class="thumb ${i === 0 ? "active" : ""}" data-src="${escapeHtml(img)}">
                <img src="${escapeHtml(img)}" alt="thumb" referrerpolicy="no-referrer" onerror="this.src='https://placehold.co/70x60/f8f9fb/999?text=No'; this.onerror=null;">
              </div>
            `).join("")}
          </div>
        </div>

        <div class="detailPanel">
          <div class="brandLine">Brand: <b>${escapeHtml(p.brand || "-")}</b></div>
          <div class="detailName">${escapeHtml(p.title)}</div>
          <div class="detailPrice">
            ${money(price)}
            ${oldPrice > price ? `<span class="oldPrice">${money(oldPrice)}</span>` : ""}
          </div>

          <div style="margin:10px 0; color:var(--muted)">
            Release Date: <b>${issueDate}</b>
          </div>

          <div style="margin:10px 0; color:${outOfStock ? "red" : "var(--muted)"}">
            Stock: <b>${stock}</b> units ${outOfStock ? "❌" : ""}
          </div>

          <div style="margin:10px 0;">${stars(rating)} <b>${rating.toFixed(1)}</b></div>

          <div class="detailActions">
            <div class="qtyControl">
              <button class="qbtn" id="qtyMinus" ${outOfStock ? "disabled" : ""}>−</button>
              <div class="qval" id="qtyVal">1</div>
              <button class="qbtn" id="qtyPlus" ${outOfStock ? "disabled" : ""}>+</button>
            </div>

            <button class="btn gold" id="addToCartBtn" ${outOfStock ? "disabled" : ""}>
              ${outOfStock ? "Out of Stock ❌" : "Add to Cart 🛒"}
            </button>

            <button class="btn ghost" id="rateBtn">Rate ⭐</button>
          </div>

          <!-- Tabs: Details / Review -->
          <div class="tabs">
            <div class="tab active" data-tab="details">Details</div>
            <div class="tab" data-tab="reviews">Review (${reviewCount})</div>
          </div>

          <div class="tabContent" id="tabContent">
            <!-- Details tab content (default) -->
            <div id="detailsTab">
              <p>${escapeHtml(p.description || "No description available")}</p>
              <p>Category: <b>${escapeHtml(p.category?.name || "-")}</b></p>
              <p>Warranty: <b>${p.warranty || "-"}</b></p>
            </div>

            <!-- Reviews tab content (hidden by default) -->
            <div id="reviewsTab" class="hidden">
              ${(reviews.length > 0 || ratings.length > 0) ? `
                ${reviews.map(rev => `
                  <div class="reviewItem">
                    <div class="avatar">${rev.avatar ? `<img src="${escapeHtml(rev.avatar)}" style="width:100%;height:100%;border-radius:999px;object-fit:cover;" onerror="this.parentElement.innerHTML='👤'">` : '👤'}</div>
                    <div style="flex:1;">
                      <div class="reviewName">${escapeHtml(rev.firstName || "Anonymous")} ${escapeHtml(rev.lastName || "")}</div>
                      <div>${stars(rev.rating || 0)} <span style="color:var(--muted);font-size:11px;">(${(rev.rating || 0).toFixed(1)})</span></div>
                      ${rev.comment ? `<div class="reviewText">${escapeHtml(rev.comment)}</div>` : ''}
                    </div>
                  </div>
                `).join("")}
               ${ratings.map((rObj, idx) => {
  const numRating =
    typeof rObj === "object" && rObj !== null
      ? Number(rObj.value ?? rObj.rating ?? rObj.rate ?? 0)  
      : Number(rObj) || 0;

  const uid = (typeof rObj === "object" && rObj !== null) ? (rObj.userId || rObj.user_id || rObj._id) : null;
  const cachedUser = uid ? userCache[uid] : null;

  let userName;
  let userAvatar;

  if (cachedUser && (cachedUser.firstName || cachedUser.lastName)) {
    userName = `${escapeHtml(cachedUser.firstName || "")} ${escapeHtml(cachedUser.lastName || "")}`.trim();
    userAvatar = cachedUser.avatar
      ? `<img src="${escapeHtml(cachedUser.avatar)}" style="width:100%;height:100%;border-radius:999px;object-fit:cover;" onerror="this.parentElement.innerHTML='👤'">`
      : '👤';
  } else if (uid) {
    userName = `User ${String(uid).slice(0, 6)}...`;
    userAvatar = '👤';
  } else {
    userName = `User ${idx + 1}`;
    userAvatar = '👤';
  }

  return `
    <div class="reviewItem">
      <div class="avatar">${userAvatar}</div>
      <div style="flex:1;">
        <div class="reviewName">${userName}</div>
        <div>${stars(numRating)} <span style="color:var(--muted);font-size:11px;">(${numRating})</span></div>
      </div>
    </div>
  `;
}).join("")}

              ` : `<p style="color:var(--muted)">No reviews yet</p>`}
            </div>
          </div>
        </div>
      </div>

      <!-- Rating Modal -->
      <div class="modalBackdrop hidden" id="ratingModal">
        <div class="modal">
          <div class="modalHead">
            <div class="modalTitle">Rate this product</div>
            <button class="iconBtn" id="closeRatingModal">✕</button>
          </div>
          <p style="color:var(--muted); font-size:12px; margin-bottom:10px;">Choose a rating (1-5)</p>
          <div class="ratingRow" id="ratingStars">
            <button class="starBtn" data-rating="1">☆</button>
            <button class="starBtn" data-rating="2">☆</button>
            <button class="starBtn" data-rating="3">☆</button>
            <button class="starBtn" data-rating="4">☆</button>
            <button class="starBtn" data-rating="5">☆</button>
          </div>
          <button class="btn gold" id="submitRating">OK</button>
          <div class="authMessage" id="ratingMessage"></div>
        </div>
      </div>
    `;

    // Thumbnails 
    const thumbsContainer = document.querySelector(".thumbs");
    if (thumbsContainer) {
      thumbsContainer.addEventListener("click", (e) => {
        const thumb = e.target.closest(".thumb");
        if (!thumb) return;
        
        document.querySelectorAll(".thumb").forEach((x) => x.classList.remove("active"));
        thumb.classList.add("active");
        
        const bigImg = document.getElementById("bigImg");
        if (bigImg) {
          bigImg.src = thumb.getAttribute("data-src");
        }
      });
    }

    // Tabs switching
    document.querySelectorAll(".tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        const tabName = tab.getAttribute("data-tab");
        
        document.getElementById("detailsTab").classList.toggle("hidden", tabName !== "details");
        document.getElementById("reviewsTab").classList.toggle("hidden", tabName !== "reviews");
      });
    });

    // Quantity
    let qty = 1;
    const qtyVal = document.getElementById("qtyVal");
    document.getElementById("qtyMinus")?.addEventListener("click", () => {
      qty = Math.max(1, qty - 1);
      qtyVal.textContent = qty;
    });
    document.getElementById("qtyPlus")?.addEventListener("click", () => {
      qty = Math.min(stock || 1, qty + 1);
      qtyVal.textContent = qty;
    });

    // Add to cart
    document.getElementById("addToCartBtn")?.addEventListener("click", () => {
      addToCart(productId, qty);
    });

    // Rating 
    const ratingModal = document.getElementById("ratingModal");
    let selectedRating = 0;

    document.getElementById("rateBtn")?.addEventListener("click", () => {
      if (!getAccessToken()) {
        
        ratingModal.innerHTML = `
          <div class="modal">
            <div class="modalHead">
              <div class="modalTitle">Sign In Required</div>
              <button class="iconBtn" id="closeAuthPrompt">✕</button>
            </div>
            <div style="text-align:center; padding:20px 10px;">
              <div style="font-size:48px; margin-bottom:12px;">🔐</div>
              <p style="color:var(--muted); margin-bottom:20px; line-height:1.5;">
                You need to sign in to rate this product.<br>
                Create an account or sign in to continue.
              </p>
              <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
                <a class="btn gold" href="auth.html" style="min-width:120px;">Sign In</a>
                <button class="btn ghost" id="closeAuthPrompt2" style="min-width:120px;">Cancel</button>
              </div>
            </div>
          </div>
        `;
        ratingModal.classList.remove("hidden");
        document.getElementById("closeAuthPrompt")?.addEventListener("click", () => ratingModal.classList.add("hidden"));
        document.getElementById("closeAuthPrompt2")?.addEventListener("click", () => ratingModal.classList.add("hidden"));
        return;
      }
      ratingModal.classList.remove("hidden");
    });

    document.getElementById("closeRatingModal")?.addEventListener("click", () => {
      ratingModal.classList.add("hidden");
    });

    ratingModal?.addEventListener("click", (e) => {
      if (e.target === ratingModal) ratingModal.classList.add("hidden");
    });

    // Star rating 
    document.querySelectorAll("#ratingStars .starBtn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedRating = Number(btn.getAttribute("data-rating"));
        document.querySelectorAll("#ratingStars .starBtn").forEach((b, i) => {
          b.textContent = i < selectedRating ? "★" : "☆";
          b.classList.toggle("active", i < selectedRating);
        });
      });
    });

    // Submit rating
    document.getElementById("submitRating")?.addEventListener("click", async () => {
      const ratingMessage = document.getElementById("ratingMessage");

      if (selectedRating < 1) {
        ratingMessage.textContent = "Please select a rating";
        ratingMessage.className = "authMessage error";
        return;
      }

      const token = getAccessToken();

      // ავტორიზაციის შემოწმება
      if (!token) {
        ratingMessage.textContent = "Sign in to rate this product";
        ratingMessage.className = "authMessage error";
        setTimeout(() => {
          window.location.href = "auth.html";
        }, 1500);
        return;
      }

      try {
        ratingMessage.textContent = "Sending...";

        const requestBody = {
          productId: productId,
          rate: selectedRating
        };

        const res = await fetch(`https://api.everrest.educata.dev/shop/products/rate`, {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(requestBody),
        });

        const responseData = await res.json();

        if (res.ok) {
          ratingMessage.textContent = "Rating submitted! ✅";
          ratingMessage.className = "authMessage success";
          
          
          setTimeout(() => {
            window.location.reload();
          }, 2500);
        } else {
          ratingMessage.textContent = responseData.message || "Error";
          ratingMessage.className = "authMessage error";
        }
      } catch (e) {
        console.error("Error:", e);
        ratingMessage.textContent = "Error: " + e.message;
        ratingMessage.className = "authMessage error";
      }
    });

  } catch (e) {
    appEl.innerHTML = `
      <div style="text-align:center; padding:50px;">
        <div style="font-size:60px;">⚠️</div>
        <p style="color:var(--gold); font-size:18px; margin:15px 0;">Could not load product</p>
        <p style="color:var(--muted);">Please try again or go back to the catalog.</p>
        <div style="display:flex; gap:10px; justify-content:center; margin-top:20px;">
          <button class="btn gold" onclick="window.location.reload();" style="max-width:200px;">Retry 🔄</button>
          <a class="btn ghost" href="index.html" style="max-width:200px;">← Home</a>
        </div>
      </div>
    `;
  }
}

//  CART PAGE 
async function renderCart() {
  if (!appEl) return;

  if (sidebarEl) {
    sidebarEl.innerHTML = `<a class="btn ghost" href="index.html">← Home</a>`;
  }

  if (!getAccessToken()) {
    appEl.innerHTML = `
      <div class="pageTitle">My Cart</div>
      <div style="text-align:center; padding:50px;">
        <div style="font-size:60px;">🔐</div>
        <p style="color:var(--muted)">Sign in to view your cart</p>
        <a class="btn gold" href="auth.html">შესვლა</a>
      </div>
    `;
    return;
  }

  try {
    // კალათის ჩატვირთვა 
    const res = await fetch("https://api.everrest.educata.dev/shop/cart", {
      headers: { Authorization: `Bearer ${getAccessToken()}` },
    });

    if (!res.ok) {
      appEl.innerHTML = `
        <div class="pageTitle">My Cart</div>
        <div style="text-align:center; padding:50px;">
          <div style="font-size:60px;">🧺</div>
          <p style="color:var(--muted)">Cart is empty</p>
          <a class="btn gold" href="index.html">Back to Shop</a>
        </div>
      `;
      return;
    }

    const cart = await res.json();

    if (!cart.products?.length) {
      appEl.innerHTML = `
        <div class="pageTitle">My Cart</div>
        <div style="text-align:center; padding:50px;">
          <div style="font-size:60px;">🧺</div>
          <p style="color:var(--muted)">Cart is empty</p>
          <a class="btn gold" href="index.html">Back to Shop</a>
        </div>
      `;
      return;
    }

    // პროდუქტების Details
    const items = [];
    for (const item of cart.products) {
      const prodRes = await fetch(`https://api.everrest.educata.dev/shop/products/id/${item.productId}`);
      if (prodRes.ok) {
        const prod = await prodRes.json();
        items.push({ ...item, product: prod });
      }
    }

    const totalPrice = cart.total?.price?.current || 0;

    appEl.innerHTML = `
      <div class="pageTitle">My Cart</div>
      <div class="cartList">
        ${items.map((it) => `
          <div class="cartItem">
            <div class="cartImgWrap">
              <img src="${escapeHtml(it.product.thumbnail || "")}" alt="${escapeHtml(it.product.title)}" referrerpolicy="no-referrer" onerror="this.src='https://placehold.co/200x150/f8f9fb/999?text=No+Image'">
            </div>
            <div class="cartInfo">
              <div class="cartBrand">${escapeHtml(it.product.brand || "")}</div>
              <div class="cartTitle">${escapeHtml(it.product.title)}</div>
              <div class="cartPrice">${money(it.pricePerQuantity)}</div>
              <div style="color:var(--muted); font-size:12px;">Stock: ${it.product.stock || 0} | ${stars(it.product.rating || 0)} ${(it.product.rating || 0).toFixed(1)}</div>
            </div>
            <div class="qtyControl">
              <button class="qbtn" data-dec="${it.productId}">−</button>
              <div class="qval">${it.quantity}</div>
              <button class="qbtn" data-inc="${it.productId}" ${it.quantity >= it.product.stock ? "disabled" : ""}>+</button>
            </div>
            <button class="trashBtn" data-del="${it.productId}">🗑</button>
          </div>
        `).join("")}
      </div>
      <div class="bottomBar">
        <div class="totalText">Total: ${money(totalPrice)}</div>
        <div style="display:flex; gap:10px;">
          <button class="btn ghost" id="clearCart">Clear 🗑</button>
          <button class="btn gold" id="checkoutBtn">Checkout 💳</button>
        </div>
      </div>
    `;

    // რაოდენობის გაზრდა
    appEl.querySelectorAll("[data-inc]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const productId = btn.getAttribute("data-inc");
        const item = items.find((x) => x.productId === productId);
        if (!item) return;

        const res = await fetch("https://api.everrest.educata.dev/shop/cart/product", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getAccessToken()}`,
          },
          body: JSON.stringify({ id: productId, quantity: item.quantity + 1 }),
        });

        if (res.ok) {
          await updateCartBadge();
          renderCart();
        }
      });
    });

    // რაოდენობის შემცირება
    appEl.querySelectorAll("[data-dec]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const productId = btn.getAttribute("data-dec");
        const item = items.find((x) => x.productId === productId);
        if (!item) return;

        if (item.quantity <= 1) {
          // წაშლა
          await fetch("https://api.everrest.educata.dev/shop/cart/product", {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${getAccessToken()}`,
            },
            body: JSON.stringify({ id: productId }),
          });
        } else {
          await fetch("https://api.everrest.educata.dev/shop/cart/product", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${getAccessToken()}`,
            },
            body: JSON.stringify({ id: productId, quantity: item.quantity - 1 }),
          });
        }

        await updateCartBadge();
        renderCart();
      });
    });

    // წაშლა
    appEl.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const productId = btn.getAttribute("data-del");

        await fetch("https://api.everrest.educata.dev/shop/cart/product", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getAccessToken()}`,
          },
          body: JSON.stringify({ id: productId }),
        });

        await updateCartBadge();
        renderCart();
        showToast("Removed from cart 🗑", "success");
      });
    });

    // გასუფთავება
    document.getElementById("clearCart")?.addEventListener("click", async () => {
      const confirmed = await showConfirm("Are you sure you want to clear your cart?", "Clear Cart");
      if (!confirmed) return;

      await fetch("https://api.everrest.educata.dev/shop/cart", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getAccessToken()}` },
      });

      await updateCartBadge();
      renderCart();
      showToast("Cart cleared ✅", "success");
    });

    // ყიდვა (Checkout)
    document.getElementById("checkoutBtn")?.addEventListener("click", async () => {
      try {
        const res = await fetch("https://api.everrest.educata.dev/shop/cart/checkout", {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            Authorization: `Bearer ${getAccessToken()}` 
          },
        });

        if (res.ok) {
          await updateCartBadge();
          showToast("Order placed successfully! ✅", "success");
          setTimeout(() => {
            renderCart();
          }, 1500);
        } else {
          const err = await res.json();
          showToast(err.message || "Order could not be placed", "error");
        }
      } catch (e) {
        showToast("Error: " + e.message, "error");
      }
    });

  } catch (e) {
    appEl.innerHTML = `
      <div style="text-align:center; padding:50px;">
        <div style="font-size:60px;">⚠️</div>
        <p style="color:var(--gold); font-size:18px; margin:15px 0;">Could not load cart</p>
        <p style="color:var(--muted);">Please try again.</p>
        <div style="display:flex; gap:10px; justify-content:center; margin-top:20px;">
          <button class="btn gold" onclick="window.location.reload();" style="max-width:200px;">Retry 🔄</button>
          <a class="btn ghost" href="index.html" style="max-width:200px;">← Home</a>
        </div>
      </div>
    `;
  }
}

// PROFILE PAGE
async function renderProfile() {
  if (!appEl) return;

  if (sidebarEl) {
    sidebarEl.innerHTML = `
      <a class="btn ghost" href="index.html">← Home</a>
      <a class="btn gold" href="cart.html" style="margin-top:10px;">Cart 🧺</a>
    `;
  }

  // არაავტორიზებული
  if (!getAccessToken()) {
    appEl.innerHTML = `
      <div class="pageTitle">My Profile</div>
      <div style="text-align:center; padding:50px;">
        <div style="font-size:60px;">🔐</div>
        <p style="color:var(--muted)">Sign in to view your profile</p>
        <a class="btn gold" href="auth.html" style="max-width:200px; margin:0 auto;">Sign In</a>
      </div>
    `;
    return;
  }

  try {
    // მომხმარებლის ინფო ჩატვირთვა
    const res = await fetch("https://api.everrest.educata.dev/auth", {
      headers: { Authorization: `Bearer ${getAccessToken()}` },
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        appEl.innerHTML = `
          <div class="pageTitle">My Profile</div>
          <div style="text-align:center; padding:50px;">
            <div style="font-size:60px;">📧</div>
            <p style="color:var(--blue); font-size:18px; margin:15px 0;">Email Verification Required</p>
            <p style="color:var(--muted); line-height:1.6;">
              To view your profile, please verify your email address.<br>
              Check your inbox and confirm your account.
            </p>
            <div style="display:flex; gap:10px; justify-content:center; margin-top:20px; flex-wrap:wrap;">
              <a class="btn gold" href="index.html" style="max-width:200px;">Home</a>
              <button class="btn ghost" onclick="clearTokens(); clearUser(); window.location.href='auth.html';" style="max-width:200px;">Sign In With Another Account</button>
            </div>
          </div>
        `;
        return;
      }
      if (res.status === 409) {
        appEl.innerHTML = `
          <div class="pageTitle">My Profile</div>
          <div style="text-align:center; padding:50px;">
            <div style="font-size:60px;">⏳</div>
            <p style="color:var(--gold); font-size:18px; margin:15px 0;">Please verify your email.</p>
            <p style="color:var(--muted); line-height:1.6;">
              Try again after verification.
            </p>
            <div style="display:flex; gap:10px; justify-content:center; margin-top:20px; flex-wrap:wrap;">
              <button class="btn gold" onclick="window.location.reload();" style="max-width:200px;">Retry 🔄</button>
              <a class="btn ghost" href="index.html" style="max-width:200px;">Home</a>
            </div>
          </div>
        `;
        return;
      }
      throw new Error(res.status);
    }

    const user = await res.json();

    // Cookie
    setUser({ email: user.email, firstName: user.firstName });
    updateUserUI();

    const genderMap = { MALE: "Male", FEMALE: "Female", OTHER: "Other" };

    appEl.innerHTML = `
      <div class="pageTitle">My Profile</div>
      <div class="profileContainer">

        <!-- Profile Header -->
        <div class="profileHeader">
          <div class="profileAvatar">
            <img src="${escapeHtml(user.avatar || "")}" alt="Avatar" onerror="this.style.display='none'; this.parentElement.innerHTML='<div style=\\'display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:32px;\\'>👤</div>';">
          </div>
          <div class="profileInfo">
            <div class="profileName">${escapeHtml(user.firstName || "")} ${escapeHtml(user.lastName || "")}</div>
            <div class="profileEmail">${escapeHtml(user.email || "")}</div>
            <div class="profileRole">
              <span class="roleBadge">${escapeHtml(user.role || "default")}</span>
              ${user.verified ? '<span class="roleBadge" style="background:rgba(40,167,69,.15); border-color:rgba(40,167,69,.3); color:#51cf66;">✓ Verified</span>' : '<span class="roleBadge" style="background:rgba(220,53,69,.15); border-color:rgba(220,53,69,.3); color:#ff6b6b;">✕ Not Verified</span>'}
            </div>
          </div>
          <div class="profileHeaderActions">
            <button class="btn ghost" id="logoutBtn">Logout 🚪</button>
          </div>
        </div>

        <!-- Personal Information (ხილვა) -->
        <div class="profileSection" id="viewSection">
          <div class="profileSectionHead">
            <div class="profileSectionTitle">👤 Personal Information</div>
            <button class="btn ghost" id="editProfileBtn" style="width:auto; min-width:100px;">Edit ✏️</button>
          </div>
          <div class="profileGrid">
            <div class="profileField">
              <div class="profileFieldLabel">First Name</div>
              <div class="profileFieldValue">${escapeHtml(user.firstName || "-")}</div>
            </div>
            <div class="profileField">
              <div class="profileFieldLabel">Last Name</div>
              <div class="profileFieldValue">${escapeHtml(user.lastName || "-")}</div>
            </div>
            <div class="profileField">
              <div class="profileFieldLabel">Age</div>
              <div class="profileFieldValue">${user.age || "-"}</div>
            </div>
            <div class="profileField">
              <div class="profileFieldLabel">Gender</div>
              <div class="profileFieldValue">${genderMap[user.gender] || user.gender || "-"}</div>
            </div>
            <div class="profileField">
              <div class="profileFieldLabel">Phone</div>
              <div class="profileFieldValue">${escapeHtml(user.phone || "-")}</div>
            </div>
            <div class="profileField">
              <div class="profileFieldLabel">Zip Code</div>
              <div class="profileFieldValue">${escapeHtml(user.zipcode || "-")}</div>
            </div>
            <div class="profileField full">
              <div class="profileFieldLabel">Address</div>
              <div class="profileFieldValue">${escapeHtml(user.address || "-")}</div>
            </div>
            <div class="profileField full">
              <div class="profileFieldLabel">Avatar</div>
              <div class="profileFieldValue" style="font-size:11px; color:var(--muted); overflow:hidden; text-overflow:ellipsis;">${escapeHtml(user.avatar || "-")}</div>
            </div>
          </div>
        </div>

        <!-- Profile Edit (hidden) -->
        <div class="profileSection hidden" id="editSection">
          <div class="profileSectionHead">
            <div class="profileSectionTitle">✏️ Edit Profile</div>
          </div>
          <div class="profileEditGrid">
            <div class="formGroup">
              <label for="editFirstName">First Name *</label>
              <input type="text" id="editFirstName" class="input" value="${escapeHtml(user.firstName || "")}" required />
            </div>
            <div class="formGroup">
              <label for="editLastName">Last Name *</label>
              <input type="text" id="editLastName" class="input" value="${escapeHtml(user.lastName || "")}" required />
            </div>
            <div class="formGroup">
              <label for="editAge">Age *</label>
              <input type="number" id="editAge" class="input" value="${user.age || ""}" min="1" max="120" required />
            </div>
            <div class="formGroup">
              <label for="editGender">Gender *</label>
              <select id="editGender" class="input" required>
                <option value="MALE" ${user.gender === "MALE" ? "selected" : ""}>Male</option>
                <option value="FEMALE" ${user.gender === "FEMALE" ? "selected" : ""}>Female</option>
                <option value="OTHER" ${user.gender === "OTHER" ? "selected" : ""}>Other</option>
              </select>
            </div>
            <div class="formGroup">
              <label for="editPhone">Phone *</label>
              <input type="tel" id="editPhone" class="input" value="${escapeHtml(user.phone || "")}" required />
            </div>
            <div class="formGroup">
              <label for="editZipcode">Zip Code *</label>
              <input type="text" id="editZipcode" class="input" value="${escapeHtml(user.zipcode || "")}" required />
            </div>
            <div class="formGroup full">
              <label for="editAddress">Address *</label>
              <input type="text" id="editAddress" class="input" value="${escapeHtml(user.address || "")}" required />
            </div>
            <div class="formGroup full">
              <label for="editAvatar">ავატარის URL</label>
              <input type="url" id="editAvatar" class="input" value="${escapeHtml(user.avatar || "")}" />
            </div>
          </div>
          <div class="profileEditActions">
            <button class="btn gold" id="saveProfileBtn">Save ✅</button>
            <button class="btn ghost" id="cancelEditBtn">Cancel</button>
          </div>
          <div class="authMessage" id="editMessage" style="margin:0 18px 16px;"></div>
        </div>

        <!-- Change Password -->
        <div class="profileSection">
          <div class="profileSectionHead">
            <div class="profileSectionTitle">🔑 Change Password</div>
          </div>
          <div class="passwordGrid">
            <div class="formGroup">
              <label for="oldPassword">Old Password *</label>
              <input type="password" id="oldPassword" class="input" placeholder="Old Password" />
            </div>
            <div class="formGroup">
              <label for="newPassword">New Password *</label>
              <input type="password" id="newPassword" class="input" placeholder="Minimum 8 characters" />
            </div>
          </div>
          <div class="passwordActions">
            <button class="btn gold" id="changePasswordBtn">Change Password</button>
            <div class="authMessage" id="passwordMessage" style="flex:1;"></div>
          </div>
        </div>

        <!-- Delete Account -->
        <div class="profileSection dangerSection">
          <div class="profileSectionHead">
            <div class="profileSectionTitle">⚠️ Danger Zone</div>
          </div>
          <div class="dangerBody">
            <div class="dangerText">Deleting your account is irreversible. All data, cart and order history will be permanently removed.</div>
            <button class="btn danger" id="deleteAccountBtn">Delete Account 🗑</button>
          </div>
        </div>

      </div>
    `;

   

    // Logout
    document.getElementById("logoutBtn")?.addEventListener("click", async () => {
      const confirmed = await showConfirm("Are you sure you want to log out?", "Logout");
      if (!confirmed) return;

      try {
        await fetch("https://api.everrest.educata.dev/auth/sign_out", {
          method: "POST",
          headers: { Authorization: `Bearer ${getAccessToken()}` },
        });
      } catch (e) {
        console.error("Sign out error:", e);
      }

      clearTokens();
      updateUserUI();
      updateCartBadge();
      showToast("Successfully logged out ✅", "success");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1000);
    });

    // რედაქტირების ჩართვა
    document.getElementById("editProfileBtn")?.addEventListener("click", () => {
      document.getElementById("viewSection").classList.add("hidden");
      document.getElementById("editSection").classList.remove("hidden");
    });

    // რედაქტირების Cancel
    document.getElementById("cancelEditBtn")?.addEventListener("click", () => {
      document.getElementById("editSection").classList.add("hidden");
      document.getElementById("viewSection").classList.remove("hidden");
      document.getElementById("editMessage").textContent = "";
    });

    // Save Profile
    document.getElementById("saveProfileBtn")?.addEventListener("click", async () => {
      const editMessage = document.getElementById("editMessage");
      editMessage.textContent = "";

      const firstName = document.getElementById("editFirstName").value.trim();
      const lastName = document.getElementById("editLastName").value.trim();
      const age = Number(document.getElementById("editAge").value);
      const gender = document.getElementById("editGender").value;
      const phone = document.getElementById("editPhone").value.trim();
      const zipcode = document.getElementById("editZipcode").value.trim();
      const address = document.getElementById("editAddress").value.trim();
      const avatar = document.getElementById("editAvatar").value.trim() || "https://i.imgur.com/IBhCeeP.jpg";

      // ვალიდაცია
      if (!firstName || !lastName || !age || !gender || !phone || !address || !zipcode) {
        setFormMessage(editMessage, "Please fill in all required fields");
        return;
      }
      if (!isValidName(firstName)) {
        setFormMessage(editMessage, "Invalid first name (2-30 chars, Georgian or Latin)");
        return;
      }
      if (!isValidName(lastName)) {
        setFormMessage(editMessage, "Invalid last name (2-30 chars, Georgian or Latin)");
        return;
      }
      if (!isValid(age, regexData.age)) {
        setFormMessage(editMessage, "Age must be 1-120");
        return;
      }
      if (!isValid(phone, regexData.phoneGE)) {
        setFormMessage(editMessage, "Phone format: +9955XXXXXXXX or +9957XXXXXXXX");
        return;
      }
      if (!isValid(address, regexData.address)) {
        setFormMessage(editMessage, "Address must be 5-120 characters");
        return;
      }
      if (!isValid(zipcode, regexData.zipcode)) {
        setFormMessage(editMessage, "Zip code must be 4-6 digits");
        return;
      }
      if (avatar && avatar !== "https://i.imgur.com/IBhCeeP.jpg" && !isValid(avatar, regexData.url)) {
        setFormMessage(editMessage, "Invalid avatar URL");
        return;
      }

      try {
        editMessage.textContent = "Loading...";
        editMessage.className = "authMessage";

        const updateRes = await fetch("https://api.everrest.educata.dev/auth/update", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getAccessToken()}`,
          },
          body: JSON.stringify({ firstName, lastName, age, address, phone, zipcode, avatar, gender }),
        });

        const updateData = await updateRes.json();

        if (!updateRes.ok) {
          throw new Error(updateData.message || "Update failed");
        }

        setFormMessage(editMessage, "Profile updated successfully! ✅", "success");
        showToast("Profile updated ✅", "success");

        // გვერდის თავიდან ჩატვირთვა 1.5 წამში
        setTimeout(() => {
          renderProfile();
        }, 1500);

      } catch (e) {
        setFormMessage(editMessage, e.message);
      }
    });

    // Change Password
    document.getElementById("changePasswordBtn")?.addEventListener("click", async () => {
      const passwordMessage = document.getElementById("passwordMessage");
      passwordMessage.textContent = "";

      const oldPassword = document.getElementById("oldPassword").value;
      const newPassword = document.getElementById("newPassword").value;

      if (!oldPassword || !newPassword) {
        setFormMessage(passwordMessage, "Fill both fields");
        return;
      }

      if (!isValid(newPassword, regexData.password)) {
        setFormMessage(passwordMessage, "New password must be at least 8 characters");
        return;
      }

      try {
        passwordMessage.textContent = "Loading...";
        passwordMessage.className = "authMessage";

        const pwRes = await fetch("https://api.everrest.educata.dev/auth/change_password", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getAccessToken()}`,
          },
          body: JSON.stringify({ oldPassword, newPassword }),
        });

        const pwData = await pwRes.json();

        if (!pwRes.ok) {
          throw new Error(pwData.message || "Password change failed");
        }

        // ახალი ტოკენების Save
        if (pwData.access_token && pwData.refresh_token) {
          setTokens(pwData.access_token, pwData.refresh_token);
        }

        setFormMessage(passwordMessage, "Password changed successfully! ✅", "success");
        showToast("Password changed ✅", "success");

        // ველების გასუფთავება
        document.getElementById("oldPassword").value = "";
        document.getElementById("newPassword").value = "";

      } catch (e) {
        setFormMessage(passwordMessage, e.message);
      }
    });

    // Delete Account
    document.getElementById("deleteAccountBtn")?.addEventListener("click", async () => {
      const confirmed = await showConfirm(
        "Are you sure you want to delete your account? This action is irreversible!",
        "Delete Account ⚠️"
      );

      if (!confirmed) return;

      // მეორე დადასტურება
      const doubleConfirm = await showConfirm(
        "This is the final warning. All data will be permanently deleted. Do you want to continue?",
        "Final Confirmation"
      );

      if (!doubleConfirm) return;

      try {
        const delRes = await fetch("https://api.everrest.educata.dev/auth/delete", {
          method: "DELETE",
          headers: { Authorization: `Bearer ${getAccessToken()}` },
        });

        if (!delRes.ok) {
          const errData = await delRes.json();
          throw new Error(errData.message || "Account deletion failed");
        }

        clearTokens();
        showToast("Account deleted 🗑", "success");
        setTimeout(() => {
          window.location.href = "index.html";
        }, 1500);

      } catch (e) {
        showToast("Error: " + e.message, "error");
      }
    });

  } catch (e) {
    console.error("Profile error:", e);
    appEl.innerHTML = `
      <div class="pageTitle">My Profile</div>
      <div style="text-align:center; padding:50px;">
        <div style="font-size:60px;">⚠️</div>
        <p style="color:var(--gold); font-size:18px; margin:15px 0;">Could not load profile</p>
        <p style="color:var(--muted); line-height:1.6;">
          Something went wrong. Please try again or sign in again.
        </p>
        <div style="display:flex; gap:10px; justify-content:center; margin-top:20px; flex-wrap:wrap;">
          <button class="btn gold" onclick="window.location.reload();" style="max-width:200px;">Retry 🔄</button>
          <button class="btn ghost" onclick="clearTokens(); clearUser(); window.location.href='auth.html';" style="max-width:200px;">Sign In Again</button>
          <a class="btn ghost" href="index.html" style="max-width:200px;">Home</a>
        </div>
      </div>
    `;
  }
}

// BOOT 
(async function boot() {
  updateUserUI();
  await updateCartBadge();

  if (page === "auth") {
    setupAuthPage();
    if (getAccessToken()) {
      window.location.href = "index.html";
    }
  }

  if (page === "home") {
    await renderHome();
  }

  if (page === "product") {
    await renderProductDetail();
  }

  if (page === "cart") {
    await renderCart();
  }

  if (page === "profile") {
    await renderProfile();
  }
})();