(() => {
  const storageKey = "awna-menu-products";
  const categoryNames = { sushi: "سوشي", ramen: "رامن", salad: "سلطات", sides: "أطباق جانبية", drink: "مشروبات", dessert: "حلويات" };
  const categories = Object.entries(categoryNames);
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const finalMenu = [
    { id: "m-original", name: "أوريجنال", category: "sushi", price: 35, basePrice: 35, image: "m-original.png", available: true, deleted: false, sortOrder: 1 },
    { id: "m-classic", name: "كلاسيك", category: "sushi", price: 35, basePrice: 35, image: "m-classic.png", available: true, deleted: false, sortOrder: 2 },
    { id: "m-dragon", name: "دراقون", category: "sushi", price: 35, basePrice: 35, image: "m-dragon.png", available: true, deleted: false, sortOrder: 3 },
    { id: "m-ramen", name: "رامن", category: "ramen", price: 35, basePrice: 35, priceLabel: "اختر النكهة", image: "m-ramen.png", available: true, deleted: false, variants: [{ id: "cheetos", name: "شيتوس", price: 35 }, { id: "amwaj", name: "أمواج", price: 35 }], sortOrder: 4 },
    { id: "m-crab", name: "سلطة كراب", category: "salad", price: 25, basePrice: 25, image: "m-crab.png", available: true, deleted: false, sortOrder: 6 },
    { id: "m-dynamite", name: "ديناميت", category: "sides", price: 32, basePrice: 32, priceLabel: "اختر النوع", image: "m-dynamite.png", available: true, deleted: false, variants: [{ id: "shrimp", name: "روبيان", price: 35 }, { id: "chicken", name: "دجاج", price: 32 }], sortOrder: 7 },
    { id: "m-fries-cheese", name: "بطاطس حلزوني", category: "sides", price: 12, basePrice: 12, priceLabel: "اختر النوع", image: "m-fries.png", available: true, deleted: false, variants: [{ id: "cheese", name: "بالجبن", price: 15 }, { id: "plain", name: "بدون جبن", price: 12 }], sortOrder: 8 },
    { id: "m-corndog", name: "كورن دوغ", category: "sides", price: 25, basePrice: 25, image: "m-corndog.png", available: true, deleted: false, sortOrder: 10 },
    { id: "m-pepsi", name: "بيبسي", category: "drink", price: 4, basePrice: 4, image: "m-pepsi.png", available: true, deleted: false, sortOrder: 11 },
    { id: "m-cola", name: "كولا", category: "drink", price: 4, basePrice: 4, image: "m-cola.png", available: true, deleted: false, sortOrder: 12 },
    { id: "m-fanta", name: "فانتا", category: "drink", price: 4, basePrice: 4, image: "m-fanta.png", available: true, deleted: false, sortOrder: 13 },
    { id: "m-dew", name: "ديو", category: "drink", price: 4, basePrice: 4, image: "m-dew.png", available: true, deleted: false, sortOrder: 14 },
    { id: "m-water", name: "مياه", category: "drink", price: 2, basePrice: 2, image: "m-water.png", available: true, deleted: false, sortOrder: 15 },
    { id: "m-kimbap", name: "كيمباب", category: "sushi", price: 13, basePrice: 13, image: "m-kimbap.png?v=one", available: true, deleted: false, sortOrder: 17 },
    { id: "m-swiss-roll", name: "سويس رول", category: "dessert", price: 10, basePrice: 10, image: "m-swiss-roll.png", available: true, deleted: false, sortOrder: 18 },
    { id: "m-tiramisu", name: "تراميسو", category: "dessert", price: 23, basePrice: 23, image: "m-tiramisu.png", available: true, deleted: false, sortOrder: 19 },
    { id: "m-cheesecake", name: "تشيز كيك", category: "dessert", price: 23, basePrice: 23, image: "m-cheesecake.png?v=blueberry1", available: true, deleted: false, sortOrder: 20 },
    { id: "m-tbm-cake", name: "ماربل كيك", category: "dessert", price: 20, basePrice: 20, priceLabel: "٤ قطع", image: "m-tbm-cake.png?v=single", available: true, deleted: false, sortOrder: 21 },
    { id: "m-boba", name: "بوبا تي", category: "drink", price: 25, basePrice: 25, priceLabel: "اختر النوع", image: "m-boba.png", available: true, deleted: false, variants: [{ id: "original", name: "أوريجنال", price: 25 }, { id: "mocha", name: "موكا", price: 25 }], sortOrder: 16 }
  ];
  const normalizeVariants = (variants) => Array.isArray(variants)
    ? variants.filter((variant) => variant && typeof variant.id === "string" && typeof variant.name === "string" && Number.isFinite(Number(variant.price)) && Number(variant.price) >= 0)
      .map((variant) => ({ id: variant.id, name: variant.name, price: Number(variant.price) }))
    : [];
  const formatPrice = (product) => {
    const prices = normalizeVariants(product.variants).map((variant) => variant.price);
    if (!prices.length) return `${product.price} AED`;
    const min = Math.min(...prices), max = Math.max(...prices);
    return min === max ? `${min} AED` : `${min}–${max} AED`;
  };
  const ensureVariantSelect = (card, product) => {
    const variants = normalizeVariants(product.variants);
    card.querySelectorAll(".menu-variant").forEach((select) => select.remove());
    if (!variants.length) return;
    const select = document.createElement("select");
    select.className = "menu-variant";
    select.dataset.productName = product.name;
    select.setAttribute("aria-label", `اختار النوع ${product.name}`);
    select.innerHTML = `<option value="" selected disabled>اختار النوع</option>${variants.map((variant) =>
      `<option value="${escapeHtml(variant.id)}" data-ar-name="${escapeHtml(variant.name)}" data-en-name="${escapeHtml(variant.name)}" data-price="${Number(variant.price)}">${escapeHtml(variant.name)} · ${Number(variant.price)} AED</option>`
    ).join("")}`;
    select.addEventListener("change", () => {
      const selected = variants.find((variant) => variant.id === select.value);
      if (selected) {
        const price = card.querySelector(".dish-price");
        if (price) price.textContent = `${selected.price} AED`;
      }
    });
    card.querySelector(".dish-title-line")?.after(select);
  };
  const normalizePrice = (value) => {
    const normalized = String(value).trim().replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))).replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(",", ".");
    const price = Number(normalized);
    return normalized && Number.isFinite(price) && price >= 0 ? price : null;
  };
  const parseVariantLines = (value, previous = []) => {
    const lines = value.split("\n").map((line) => line.trim()).filter(Boolean);
    const variants = [];
    for (const [index, line] of lines.entries()) {
      const separator = line.lastIndexOf(":");
      if (separator < 1) return null;
      const name = line.slice(0, separator).trim();
      const price = normalizePrice(line.slice(separator + 1));
      if (!name || price === null || variants.some((variant) => variant.name === name)) return null;
      const old = previous.find((variant) => variant.name === name) || previous[index];
      variants.push({ id: old?.id || `option-${index + 1}`, name, price });
    }
    return variants;
  };

  async function getProducts() {
    const supabase = window.awnaSupabase;
    if (supabase) {
      const { data: remote, error } = await supabase.from("menu_items").select("*").order("sort_order");
      if (!error) {
        const remoteById = new Map((remote || []).map((item) => [item.id, item]));
        return finalMenu
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((canonical) => {
            const item = remoteById.get(canonical.id);
            return item
              ? { ...canonical, image: item.image_url || canonical.image, available: item.active !== false, deleted: item.deleted === true ? true : canonical.deleted }
              : canonical;
          });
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
        variants: normalizeVariants(JSON.parse(card.dataset.variants || "[]")),
        image: imagePath,
        category: card.dataset.category,
        available: legacyAvailability[card.querySelector(".dish-title").textContent.trim()] !== false,
        deleted: false
      };
    });
    if (!stored) return seeded;

    const savedProducts = JSON.parse(stored);
    const savedIds = new Set(savedProducts.map((product) => product.id));
    const refreshedIds = new Set(["m-ramen", "m-dynamite", "m-fries-cheese", "m-boba", "m-kimbap"]);
    const retiredIds = new Set(["m-fries", "m-fries-plain"]);
    const migrated = savedProducts.map((product) => {
      const base = seeded.find((item) => item.id === product.id);
      const merged = {
        ...base,
        ...product,
        basePrice: product.basePrice ?? base?.basePrice ?? product.price,
        priceLabel: product.priceLabel ?? base?.priceLabel ?? ""
      };
      if (base && refreshedIds.has(product.id)) return { ...merged, ...base, available: product.available !== false };
      if (retiredIds.has(product.id)) return { ...merged, available: false, deleted: true };
      return merged;
    });
    return [...migrated, ...seeded.filter((product) => !savedIds.has(product.id))];
  }

  function applyMenu(products) {
    for (const p of products) if (p.id === "m-tbm-cake" && /TBM/i.test(p.name)) p.name = "ماربل كيك";
    // Only replace the legacy pink-backed JPEG. Keep future uploads intact.
    products = products.map(p => p.id === "m-tiramisu" && p.image?.length === 100599 &&
      p.image.startsWith("data:image/jpeg;base64,") && p.image.endsWith("NxThQOlLQNPU/9k=")
      ? { ...p, image: "m-tiramisu.png" } : p);
    for (const product of products) {
      if(product.id==="m-tbm-cake" && (!product.image || product.image==="m-tbm-cake.png" || product.image.includes("placeholder.svg"))) product.image="m-tbm-cake.png?v=single";
      if(product.id==="m-kimbap" && (!product.image || product.image==="m-kimbap.png" || product.image.includes("placeholder.svg"))) product.image="m-kimbap.png?v=one";
      if(product.id==="m-cheesecake" && (!product.image || product.image.split('?')[0]==="m-cheesecake.png" || product.image.includes("menu-new-item-placeholder.svg"))) product.image="m-cheesecake.png?v=blueberry1";
      if (["m-boba","m-tiramisu","m-cheesecake","m-kimbap","m-swiss-roll","m-tbm-cake"].includes(product.id) &&
          (!product.image || product.image.includes("menu-new-item-placeholder.svg") || product.image.includes("menu-kimbap-placeholder.svg"))) {
        product.image = product.id + ".png";
      }
    }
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
      price.textContent = formatPrice(product);
      ensureVariantSelect(card, product);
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
      card.querySelector(".dish-price").textContent = formatPrice(product);
      ensureVariantSelect(card, product);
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
    style.textContent = `.product-add,.product-action{border:1px solid #e9e1e4;border-radius:4px;background:white;color:#4a2640;padding:7px 9px;font-size:9px;cursor:pointer}.product-add{background:#4a2640;color:white;border-color:#4a2640;white-space:nowrap}.product-actions{display:flex;align-items:center;gap:5px}.product-action.delete{color:#a44949}.products{max-height:430px;overflow:auto}.product{grid-template-columns:36px minmax(70px,1fr) auto auto;gap:7px}.product-name{font-size:9px}.variant-prices{max-width:230px;margin-top:4px;color:#847780;font-size:8px;line-height:1.6}.product-dialog{width:min(440px,calc(100% - 28px));border:1px solid #e9e1e4;border-radius:7px;padding:0;background:#fffdfb;color:#30272d;font-family:inherit}.product-dialog::backdrop{background:#30272d88}.product-form{padding:21px}.product-form h2{margin:0 0 17px;font-size:17px}.product-form label{display:grid;gap:6px;margin:12px 0;font-size:10px}.product-form input,.product-form select,.product-form textarea{min-width:0;width:100%;min-height:39px;border:1px solid #e9e1e4;border-radius:4px;padding:8px 10px;background:white;font-size:11px}.product-form textarea{resize:vertical;line-height:1.6}.product-image-preview{display:block;width:90px;height:90px;margin:8px 0;object-fit:contain;background:#f2cdde;border-radius:4px}.product-form input[type=file]{height:auto;padding:8px}.form-actions{display:flex;justify-content:flex-start;gap:8px;margin-top:18px}.form-actions button{min-height:38px;padding:0 15px;border:1px solid #4a2640;border-radius:4px;background:#4a2640;color:white;font-size:10px;cursor:pointer}.form-actions .cancel{background:transparent;color:#4a2640}`;
    document.head.append(style);

    const priceStyle = document.createElement("style");
    priceStyle.textContent = `.product-price{display:flex;align-items:center;gap:4px}.price-edit{width:72px;height:27px;border:1px solid #e9e1e4;border-radius:3px;padding:0 6px;background:#fff;font:10px "DM Sans",sans-serif;color:#30272d}.price-edit:focus{border-color:#d96b58}`;
    document.head.append(priceStyle);

    const dialog = document.createElement("dialog");
    dialog.className = "product-dialog";
    dialog.innerHTML = `<form class="product-form"><h2 id="product-dialog-title">إضافة صنف</h2><label>اسم الصنف<input name="name" required maxlength="60"></label><label class="single-price">السعر (د.إ)<input name="price" type="number" min="0" step="0.5" required></label><label>الأنواع والأسعار (اختياري، كل نوع في سطر مثل «شيتوس: 35»)<textarea name="variants" rows="3"></textarea></label><label>الفئة<select name="category" required>${categories.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label><input name="image" type="hidden"><label>صورة الصنف<input name="file" type="file" accept="image/*"></label><img class="product-image-preview" alt="معاينة صورة الصنف"><div class="form-actions"><button type="submit">حفظ الصنف</button><button class="cancel" type="button">إلغاء</button></div></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector("form");
    let editingId = null;
    let selectedImage = "";
    const syncPriceField = () => {
      const hasVariants = Boolean(form.elements.variants.value.trim());
      form.querySelector(".single-price").hidden = hasVariants;
      form.elements.price.required = !hasVariants;
      form.elements.price.disabled = hasVariants;
    };
    form.elements.variants.addEventListener("input", syncPriceField);
    const save = () => {
      localStorage.setItem(storageKey, JSON.stringify(products));
      renderProducts();
      applyMenu(products);
      const supabase = window.awnaSupabase;
      if (supabase) {
        supabase.auth.getSession().then(({ data }) => {
          if (!data.session) return;
          const rows = products.map((product, index) => ({ id: product.id, name: product.name, category: product.category, price: product.price, base_price: product.basePrice ?? product.price, price_label: product.priceLabel || "", variants: normalizeVariants(product.variants), image_url: product.image, active: product.available !== false, deleted: product.deleted === true, sort_order: index, updated_at: new Date().toISOString() }));
          return supabase.from("menu_items").upsert(rows).then(({ error }) => {
            if (error) alert("حُفظ التغيير محليًا، لكن تعذّر مزامنته مع المنيو المنشور.");
          });
        });
      }
    };
    const renderProducts = () => {
      const activeProducts = products.filter((product) => !product.deleted);
      list.innerHTML = activeProducts.map((product) => {
        const variants = normalizeVariants(product.variants);
        const price = variants.length
          ? `<div class="variant-prices">${variants.map((variant) => `${escapeHtml(variant.name)}: ${Number(variant.price)} AED`).join(" · ")}</div>`
          : `<div class="product-price"><input class="price-edit" type="text" inputmode="decimal" value="${escapeHtml(product.price)}" aria-label="سعر ${escapeHtml(product.name)}" data-price-id="${escapeHtml(product.id)}"><span>AED</span></div>`;
        return `<div class="product"><img src="${escapeHtml(product.image)}" alt=""><div><div class="product-name">${escapeHtml(product.name)}</div>${price}</div><button class="switch" type="button" role="switch" aria-checked="${product.available !== false}" aria-label="تبديل توفر ${escapeHtml(product.name)}" data-action="availability" data-id="${escapeHtml(product.id)}"></button><span class="product-actions"><button class="product-action" type="button" data-action="edit" data-id="${escapeHtml(product.id)}">تعديل</button><button class="product-action delete" type="button" data-action="delete" data-id="${escapeHtml(product.id)}">حذف</button></span></div>`;
      }).join("");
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
      form.elements.variants.value = normalizeVariants(product?.variants).map((variant) => `${variant.name}: ${Number(variant.price)}`).join("\n");
      syncPriceField();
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
      const variants = parseVariantLines(form.elements.variants.value, normalizeVariants(existing?.variants));
      if (!variants) { alert("تأكد من كتابة كل خيار بهذا الشكل: الاسم: السعر"); return; }
      const price = variants.length ? Math.min(...variants.map((variant) => variant.price)) : Number(form.elements.price.value);
      const product = {
        id: editingId || `product-${crypto.randomUUID()}`,
        name: form.elements.name.value.trim(),
        price,
        basePrice: variants.length ? price : existing?.basePrice ?? price,
        priceLabel: existing?.priceLabel || "",
        variants,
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
      const price = normalizePrice(input.value);
      if (price === null) {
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
        variants: normalizeVariants(item.variants),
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
