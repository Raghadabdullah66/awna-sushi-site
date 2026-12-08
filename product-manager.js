(() => {
  const storageKey = "awna-menu-products";
  const categoryNames = { sushi: "سوشي", ramen: "رامن", salad: "سلطات", sides: "أطباق جانبية", drink: "مشروبات", dessert: "حلويات" };
  const categories = Object.entries(categoryNames);
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

  async function getProducts() {
    const supabase = window.awnaSupabase;
    if (supabase) {
      const { data: remote, error } = await supabase.from("menu_items").select("*").order("sort_order");
      if (!error) {
        return remote.map((item) => ({
          id: item.id,
          name: item.name,
          category: item.category,
          price: Number(item.price),
          basePrice: Number(item.base_price ?? item.price),
          priceLabel: item.price_label || "",
          image: item.image_url,
          available: item.active,
          deleted: item.deleted
        }));
      }
    }
    const stored = localStorage.getItem(storageKey);
    const response = await fetch("menu.html");
    if (!response.ok) throw new Error("تعذر تحميل بيانات المنيو");
    const documentCopy = new DOMParser().parseFromString(await response.text(), "text/html");
    const legacyAvailability = JSON.parse(localStorage.getItem("awna-availability") || "{}");
    const seeded = [...documentCopy.querySelectorAll(".dish-card")].map((card) => {
      const image = card.querySelector("img");
      const imagePath = image.getAttribute("src");
      const priceText = card.querySelector(".dish-price")?.textContent || card.querySelector(".dish-meta")?.textContent || "0";
      const price = Number((priceText.match(/[\d.]+/) || ["0"])[0]);
      return {
        id: card.dataset.productId || imagePath.split("/").pop().replace(/\.[^.]+$/, ""),
        name: card.querySelector(".dish-title").textContent.trim(),
        price,
        basePrice: price,
        priceLabel: card.querySelector(".dish-meta")?.textContent.trim() || "",
        image: imagePath,
        category: card.dataset.category,
        available: legacyAvailability[card.querySelector(".dish-title").textContent.trim()] !== false,
        deleted: false
      };
    });
    if (!stored) return seeded;

    const savedProducts = JSON.parse(stored);
    const savedIds = new Set(savedProducts.map((product) => product.id));
    const migrated = savedProducts.map((product) => {
      const base = seeded.find((item) => item.id === product.id);
      return {
        ...base,
        ...product,
        basePrice: product.basePrice ?? base?.basePrice ?? product.price,
        priceLabel: product.priceLabel ?? base?.priceLabel ?? ""
      };
    });
    return [...migrated, ...seeded.filter((product) => !savedIds.has(product.id))];
  }

  function applyMenu(products) {
    const grid = document.querySelector(".menu-grid");
    if (!grid) return;
    const originals = [...grid.querySelectorAll(".dish-card")];
    const originalIds = new Set();
    originals.forEach((card) => {
      const originalImage = card.querySelector("img").getAttribute("src");
      const id = card.dataset.productId || originalImage.split("/").pop().replace(/\.[^.]+$/, "");
      card.dataset.productId = id;
      originalIds.add(id);
      const product = products.find((item) => item.id === id);
      if (!product || product.deleted) {
        card.remove();
        return;
      }
      card.dataset.category = product.category;
      card.hidden = !product.available;
      const image = card.querySelector("img");
      image.src = product.image;
      image.alt = product.name;
      card.querySelector(".dish-title").textContent = product.name;
      let price = card.querySelector(".dish-price");
      if (!price) {
        const priceOptions = card.querySelector(".dish-meta");
        if (priceOptions && product.price === product.basePrice) return;
        if (priceOptions) {
          priceOptions.textContent = `${product.price} AED`;
          return;
        }
        price = document.createElement("span");
        price.className = "dish-price";
        card.querySelector(".dish-title-line").append(price);
      }
      price.textContent = `${product.price} AED`;
    });

    products.filter((product) => !product.deleted && !originalIds.has(product.id)).forEach((product) => {
      const card = document.createElement("article");
      card.className = "dish-card mcard";
      card.dataset.productId = product.id;
      card.dataset.category = product.category;
      card.hidden = !product.available;
      card.innerHTML = `<div class="dish-visual pink"><img loading="lazy"></div><div class="dish-info"><div class="dish-title-line"><h3 class="dish-title"></h3><span class="dish-price"></span></div></div>`;
      card.querySelector("img").src = product.image;
      card.querySelector("img").alt = product.name;
      card.querySelector(".dish-title").textContent = product.name;
      card.querySelector(".dish-price").textContent = `${product.price} AED`;
      grid.append(card);
    });

    const refreshVisibility = () => {
      const activeCategory = document.querySelector(".category[aria-pressed='true']")?.dataset.filter || "all";
      const query = document.getElementById("searchInput")?.value.trim().toLocaleLowerCase("ar") || "";
      let visible = 0;
      grid.querySelectorAll(".dish-card").forEach((card) => {
        const show = (activeCategory === "all" || card.dataset.category === activeCategory) && card.textContent.toLocaleLowerCase("ar").includes(query);
        card.hidden = !show;
        if (show) visible += 1;
      });
      const empty = document.querySelector(".empty-state");
      if (empty) empty.style.display = visible ? "none" : "block";
    };
    document.querySelectorAll(".category").forEach((button) => button.addEventListener("click", refreshVisibility));
    document.getElementById("searchInput")?.addEventListener("input", refreshVisibility);
  }

  function setupDashboard(products) {
    const list = document.getElementById("products");
    if (!list) return;
    const panelHead = list.closest(".panel").querySelector(".panel-head");
    const addButton = document.createElement("button");
    addButton.className = "product-add";
    addButton.type = "button";
    addButton.textContent = "+ إضافة صنف";
    panelHead.append(addButton);

    const style = document.createElement("style");
    style.textContent = `.product-add,.product-action{border:1px solid #e9e1e4;border-radius:4px;background:white;color:#4a2640;padding:7px 9px;font-size:9px;cursor:pointer}.product-add{background:#4a2640;color:white;border-color:#4a2640;white-space:nowrap}.product-actions{display:flex;align-items:center;gap:5px}.product-action.delete{color:#a44949}.products{max-height:430px;overflow:auto}.product{grid-template-columns:36px minmax(70px,1fr) auto auto;gap:7px}.product-name{font-size:9px}.product-dialog{width:min(440px,calc(100% - 28px));border:1px solid #e9e1e4;border-radius:7px;padding:0;background:#fffdfb;color:#30272d;font-family:inherit}.product-dialog::backdrop{background:#30272d88}.product-form{padding:21px}.product-form h2{margin:0 0 17px;font-size:17px}.product-form label{display:grid;gap:6px;margin:12px 0;font-size:10px}.product-form input,.product-form select{min-width:0;width:100%;height:39px;border:1px solid #e9e1e4;border-radius:4px;padding:0 10px;background:white;font-size:11px}.product-image-preview{display:block;width:90px;height:90px;margin:8px 0;object-fit:contain;background:#f2cdde;border-radius:4px}.product-form input[type=file]{height:auto;padding:8px}.form-actions{display:flex;justify-content:flex-start;gap:8px;margin-top:18px}.form-actions button{min-height:38px;padding:0 15px;border:1px solid #4a2640;border-radius:4px;background:#4a2640;color:white;font-size:10px;cursor:pointer}.form-actions .cancel{background:transparent;color:#4a2640}`;
    document.head.append(style);

    const priceStyle = document.createElement("style");
    priceStyle.textContent = `.product-price{display:flex;align-items:center;gap:4px}.price-edit{width:72px;height:27px;border:1px solid #e9e1e4;border-radius:3px;padding:0 6px;background:#fff;font:10px "DM Sans",sans-serif;color:#30272d}.price-edit:focus{border-color:#d96b58}`;
    document.head.append(priceStyle);

    const dialog = document.createElement("dialog");
    dialog.className = "product-dialog";
    dialog.innerHTML = `<form class="product-form"><h2 id="product-dialog-title">إضافة صنف</h2><label>اسم الصنف<input name="name" required maxlength="60"></label><label>السعر (د.إ)<input name="price" type="number" min="0" step="0.5" required></label><label>الفئة<select name="category" required>${categories.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label><input name="image" type="hidden"><label>صورة الصنف<input name="file" type="file" accept="image/*"></label><img class="product-image-preview" alt="معاينة صورة الصنف"><div class="form-actions"><button type="submit">حفظ الصنف</button><button class="cancel" type="button">إلغاء</button></div></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector("form");
    let editingId = null;
    let selectedImage = "";
    const save = () => {
      localStorage.setItem(storageKey, JSON.stringify(products));
      renderProducts();
      applyMenu(products);
      const supabase = window.awnaSupabase;
      if (supabase) {
        supabase.auth.getSession().then(({ data }) => {
          if (!data.session) return;
          const rows = products.map((product, index) => ({ id: product.id, name: product.name, category: product.category, price: product.price, base_price: product.basePrice ?? product.price, price_label: product.priceLabel || "", image_url: product.image, active: product.available !== false, deleted: product.deleted === true, sort_order: index, updated_at: new Date().toISOString() }));
          return supabase.from("menu_items").upsert(rows).then(({ error }) => {
            if (error) alert("حُفظ التغيير محليًا، لكن تعذّر مزامنته مع المنيو المنشور.");
          });
        });
      }
    };
    const renderProducts = () => {
      const activeProducts = products.filter((product) => !product.deleted);
      list.innerHTML = activeProducts.map((product) => `<div class="product"><img src="${escapeHtml(product.image)}" alt=""><div><div class="product-name">${escapeHtml(product.name)}</div><div class="product-price"><input class="price-edit" type="text" inputmode="decimal" value="${escapeHtml(product.price)}" aria-label="سعر ${escapeHtml(product.name)}" data-price-id="${escapeHtml(product.id)}"><span>AED</span></div></div><button class="switch" type="button" role="switch" aria-checked="${product.available !== false}" aria-label="تبديل توفر ${escapeHtml(product.name)}" data-action="availability" data-id="${escapeHtml(product.id)}"></button><span class="product-actions"><button class="product-action" type="button" data-action="edit" data-id="${escapeHtml(product.id)}">تعديل</button><button class="product-action delete" type="button" data-action="delete" data-id="${escapeHtml(product.id)}">حذف</button></span></div>`).join("");
      const available = activeProducts.filter((product) => product.available !== false).length;
      const counter = document.getElementById("available-count");
      if (counter) counter.innerHTML = `${new Intl.NumberFormat("ar").format(available)} <small>/ ${new Intl.NumberFormat("ar").format(activeProducts.length)}</small>`;
    };
    const openEditor = (product) => {
      editingId = product?.id || null;
      selectedImage = product?.image || "";
      document.getElementById("product-dialog-title").textContent = product ? "تعديل الصنف" : "إضافة صنف";
      form.elements.name.value = product?.name || "";
      form.elements.price.value = product?.price ?? "";
      form.elements.category.value = product?.category || "sushi";
      form.elements.image.value = product?.image || "";
      form.elements.file.value = "";
      dialog.querySelector(".product-image-preview").src = selectedImage;
      dialog.showModal();
      form.elements.name.focus();
    };
    const updatePreview = () => {
      selectedImage = form.elements.image.value.trim();
      dialog.querySelector(".product-image-preview").src = selectedImage;
    };
    form.elements.image.addEventListener("input", updatePreview);
    form.elements.file.addEventListener("change", () => {
      const file = form.elements.file.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          const scale = Math.min(1, 480 / Math.max(image.width, image.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(image.width * scale);
          canvas.height = Math.round(image.height * scale);
          canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
          selectedImage = canvas.toDataURL("image/jpeg", 0.75);
          form.elements.image.value = "";
          dialog.querySelector(".product-image-preview").src = selectedImage;
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
    addButton.addEventListener("click", () => openEditor(null));
    dialog.querySelector(".cancel").addEventListener("click", () => dialog.close());
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const existing = editingId ? products.find((item) => item.id === editingId) : null;
      const product = {
        id: editingId || `product-${crypto.randomUUID()}`,
        name: form.elements.name.value.trim(),
        price: Number(form.elements.price.value),
        basePrice: existing?.basePrice ?? existing?.price ?? Number(form.elements.price.value),
        priceLabel: existing?.priceLabel || "",
        category: form.elements.category.value,
        image: selectedImage || form.elements.image.value.trim(),
        available: existing ? existing.available !== false : true,
        deleted: false
      };
      if (!product.image) { form.elements.file.focus(); return; }
      if (editingId) products[products.findIndex((item) => item.id === editingId)] = product;
      else products.push(product);
      try {
        save();
        dialog.close();
      } catch (error) {
        alert("تعذر حفظ التغييرات. جرّب صورة أصغر.");
      }
    });
    list.onclick = null;
    list.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-action]");
      if (!button) return;
      const product = products.find((item) => item.id === button.dataset.id);
      if (button.dataset.action === "edit") openEditor(product);
      if (button.dataset.action === "availability") {
        product.available = !product.available;
        save();
      }
      if (button.dataset.action === "delete" && confirm(`حذف ${product.name} من المنيو؟`)) {
        product.deleted = true;
        save();
      }
    });
    list.addEventListener("keydown", (event) => {
      if (event.target.matches(".price-edit") && event.key === "Enter") {
        event.preventDefault();
        event.target.blur();
      }
    });
    list.addEventListener("change", (event) => {
      const input = event.target.closest(".price-edit");
      if (!input) return;
      const product = products.find((item) => item.id === input.dataset.priceId);
      const normalized = input.value.trim().replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))).replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(",", ".");
      const price = Number(normalized);
      if (!normalized || !Number.isFinite(price) || price < 0) {
        input.value = product.price;
        input.setCustomValidity("أدخل سعرًا صحيحًا");
        input.reportValidity();
        return;
      }
      input.setCustomValidity("");
      product.price = price;
      save();
    });
    window.addEventListener("awna:admin-authenticated", async () => {
      if (!window.awnaSupabase) return;
      const { data: remote, error } = await window.awnaSupabase.from("menu_items").select("*").order("sort_order");
      if (error || !remote?.length) return;
      products.splice(0, products.length, ...remote.map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        price: Number(item.price),
        basePrice: Number(item.base_price ?? item.price),
        priceLabel: item.price_label || "",
        image: item.image_url,
        available: item.active,
        deleted: item.deleted
      })));
      localStorage.setItem(storageKey, JSON.stringify(products));
      renderProducts();
      applyMenu(products);
    });
    renderProducts();
  }

  getProducts().then((products) => {
    setupDashboard(products);
    applyMenu(products);
    window.awnaMenuProducts = products;
    window.dispatchEvent(new CustomEvent("awna:menu-ready", { detail: { products } }));
    if (!localStorage.getItem(storageKey)) localStorage.setItem(storageKey, JSON.stringify(products));
  }).catch((error) => console.error("تعذر تحميل إدارة المنيو:", error));
})();
