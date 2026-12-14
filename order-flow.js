(() => {
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const cart = new Map();
  let products = [];
  let dialog;
  let cartList;
  let totalLabel;
  let statusLabel;

  const strings = {
    ar: { cart: "السلة", addToCart: "أضف للسلة +", chooseVariant: "اختر النوع أو الإضافة", title: "طلبك من أونه سوشي", close: "إغلاق", name: "الاسم", phone: "رقم الهاتف", total: "الإجمالي", perPiece: "AED لكل قطعة", remove: "حذف", quantity: "الكمية", note: "ملاحظة للصنف، مثل: جبن زيادة", notConfigured: "إرسال الطلب غير مهيأ بعد. يلزم إعداد مشروع Supabase ومفاتيحه.", received: "تم استلام طلبك رقم", thanks: "شكرًا لك!", sendFailed: "تعذر إرسال الطلب", connectFailed: "تعذر الاتصال بالخادم" },
    en: { cart: "Cart", addToCart: "Add to cart +", chooseVariant: "Choose an option", title: "Your order from Awna Sushi", close: "Close", name: "Name", phone: "Phone", total: "Total", perPiece: "AED each", remove: "Remove", quantity: "Quantity", note: "Note for this item, e.g. extra cheese", notConfigured: "Ordering is not set up yet. A Supabase project and keys are required.", received: "Your order has been received", thanks: "Thank you!", sendFailed: "Could not send the order", connectFailed: "Could not reach the server" },
  };
  const variantTranslations = { "شيتوس": "Cheetos", "أمواج": "Amwaj chips", "روبيان": "Shrimp", "دجاج": "Chicken", "بالجبن": "With cheese", "بدون جبن": "Without cheese", "أوريجنال": "Original", "موكا": "Mocha" };
  const t = (key) => strings[document.documentElement.lang === "en" ? "en" : "ar"][key];
  const variantName = (name) => document.documentElement.lang === "en" ? (variantTranslations[name] || name) : name;
  const formatPrice = (price) => Number(price).toLocaleString("en", { maximumFractionDigits: 2 });

  function applyLanguage() {
    if (!dialog) return;
    dialog.dir = document.documentElement.lang === "en" ? "ltr" : "rtl";
    document.querySelector("#order-cart [data-i18n]").textContent = t("cart");
    dialog.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    dialog.querySelector(".cart-close").setAttribute("aria-label", t("close"));
    document.querySelectorAll(".add-order").forEach((button) => { button.textContent = t("addToCart"); });
    document.querySelectorAll(".menu-variant").forEach((select) => {
      select.options[0].textContent = t("chooseVariant");
      select.setAttribute("aria-label", `${t("chooseVariant")} ${select.dataset.productName}`);
      [...select.options].slice(1).forEach((option) => {
        const name = document.documentElement.lang === "en" ? option.dataset.enName : option.dataset.arName;
        option.textContent = `${name} · ${formatPrice(option.dataset.price)} AED`;
      });
    });
    renderCart();
  }

  function buildUI() {
    if (document.getElementById("order-cart")) return;
    const style = document.createElement("style");
    style.textContent = `.add-order{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;margin-top:11px;padding:10px;border:0;border-radius:4px;background:#4a2640;color:#fff;font:500 10px inherit;cursor:pointer}.add-order:hover{background:#633858}.cart-fab{position:fixed;z-index:60;bottom:18px;left:18px;display:none;align-items:center;gap:9px;padding:12px 16px;border:0;border-radius:4px;background:#d96b58;color:white;font:600 11px inherit;box-shadow:0 6px 24px #30272d30;cursor:pointer}.cart-fab.visible{display:flex}.cart-count{display:grid;place-items:center;min-width:20px;height:20px;padding:0 4px;border-radius:50%;background:#fff;color:#4a2640;font:700 10px "DM Sans",sans-serif}.cart-dialog{width:min(560px,calc(100% - 24px));max-height:min(90vh,820px);padding:0;border:1px solid #e6dce1;border-radius:7px;background:#fffdfb;color:#30272d;font-family:"Readex Pro",sans-serif}.cart-dialog::backdrop{background:#30272d99;backdrop-filter:blur(3px)}.cart-content{padding:20px}.cart-header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e9e1e4;padding-bottom:13px}.cart-header h2{margin:0;font-size:18px}.cart-close{border:0;background:none;color:#4a2640;font-size:24px;cursor:pointer}.cart-lines{display:grid;gap:10px;max-height:34vh;overflow:auto;padding:14px 0}.cart-line{display:grid;grid-template-columns:52px minmax(0,1fr) 64px;gap:10px;padding-bottom:11px;border-bottom:1px solid #eee8eb}.cart-line img{width:52px;height:52px;object-fit:contain;background:#f2cdde;border-radius:3px}.cart-line-name{font-size:11px;font-weight:600}.cart-line-price{margin-top:4px;color:#847780;font:10px "DM Sans",sans-serif}.cart-line input,.cart-line textarea,.checkout-form input{width:100%;min-width:0;border:1px solid #e9e1e4;border-radius:3px;background:#fff;padding:8px;font:10px inherit;color:#30272d}.cart-line input[type=number]{height:33px;text-align:center}.cart-line textarea{grid-column:2/4;min-height:44px;resize:vertical}.checkout-form{display:grid;grid-template-columns:1fr 1fr;gap:9px}.checkout-form label{display:grid;gap:5px;font-size:9px;color:#6b5c65}.checkout-form input{height:37px}.checkout-form .wide{grid-column:1/-1}.cart-total{display:flex;justify-content:space-between;padding:13px 0;border-top:1px solid #e9e1e4;font-size:12px;font-weight:600}.cart-total strong{font:700 14px "DM Sans",sans-serif;direction:ltr}.checkout-submit{width:100%;min-height:44px;border:0;border-radius:4px;background:#4a2640;color:white;font-size:11px;font-weight:600;cursor:pointer}.checkout-submit:disabled{opacity:.55;cursor:not-allowed}.checkout-message{min-height:17px;margin:9px 0;color:#a44949;font-size:9px;text-align:center}.cart-hint{margin:9px 0 0;color:#847780;font-size:8px;line-height:1.7}@media(max-width:480px){.cart-content{padding:15px}.checkout-form{grid-template-columns:1fr}.checkout-form .wide{grid-column:auto}.cart-line{grid-template-columns:44px minmax(0,1fr) 54px}.cart-line img{width:44px;height:44px}.cart-fab{bottom:12px;left:12px}}`;
    style.textContent+=`
.cart-dialog{margin:auto;border:0;border-radius:26px;box-shadow:0 22px 80px #30162942;max-height:92dvh;overscroll-behavior:contain;color:#45243b}
.cart-dialog *{box-sizing:border-box}
.cart-content{padding:clamp(16px,4vw,28px)}
.cart-header h2{font-size:20px;line-height:1.5}
.cart-close{width:40px;height:40px;background:#f8eef1;border-radius:50%}
.cart-lines{max-height:none;overflow:visible;gap:18px;padding:20px 0 0}
.cart-line{grid-template-columns:64px minmax(0,1fr) 108px;align-items:center;gap:10px;padding-bottom:16px}
.cart-line img{width:64px;height:64px;border-radius:16px;background:#f9e6e6}
.cart-line-name{font-size:15px;overflow-wrap:anywhere}
.cart-line-price{font:12px/1.6 inherit;color:#705966;font-size:12px}
.cart-line textarea{grid-column:1/-1;min-height:42px;height:42px;border-radius:12px;font:inherit;font-size:13px;padding:10px 12px}
.cart-step{display:flex;align-items:center;background:#f8eff2;border-radius:22px;direction:ltr}
.cart-step button{border:0;background:transparent;min-width:36px;height:42px;color:#532541;cursor:pointer;font-size:21px}
.cart-step input[type=number]{border:none;background:none;appearance:textfield;padding:0;font-size:16px}
.cart-step input::-webkit-inner-spin-button{appearance:none}
.cart-total{display:flex;justify-content:space-between;align-items:center;font-size:16px;padding:18px 0;margin:0}
.cart-total strong{font:700 21px "DM Sans",sans-serif;direction:ltr}
.cart-dialog .pay-box{border-radius:18px;background:#fbf1f2;padding:16px;text-align:start}
.pay-box h3{font-size:15px;margin:0 0 12px}
.pay-brands{display:flex;gap:7px;flex-wrap:wrap}
.pay-brands span{flex:1;border:1px solid #eadde2;border-radius:10px;display:grid;place-items:center;background:white;font:600 13px/40px Arial,sans-serif;color:#211b20;white-space:nowrap}
.pay-brands span:first-child{font:bold italic 17px Arial;color:#183589}
.pay-box p{font-size:13px;color:#704653;margin:12px 0;line-height:1.6}
.pay-box>button{width:100%;min-height:48px;border:0;background:#4a2640;color:white;font:inherit;font-size:15px;border-radius:14px;cursor:pointer}
.pay-box>button:disabled{opacity:.6}
.cart-dialog :focus-visible,.add-order:focus-visible{outline:3px solid #cc6447;outline-offset:2px}
.cart-fab.visible{border-radius:24px;min-height:48px;font:inherit;background:#532541}
.add-order{border-radius:12px;min-height:44px;font-family:inherit;font-size:13px}
.checkout-message:empty{display:none}
@media(max-width:420px){.cart-line{grid-template-columns:52px minmax(0,1fr) 108px;gap:7px}.cart-line img{width:52px;height:52px}.cart-header h2{font-size:17px}.pay-box{padding:12px}.cart-line-price{font-size:11px}}
`;
document.head.append(style);
    const variantStyle = document.createElement("style");
    variantStyle.textContent = `.menu-variant{display:block;width:100%;height:34px;margin-top:8px;border:1px solid #e9e1e4;border-radius:4px;background:#fffdfb;padding:0 8px;color:#30272d;font:10px inherit}`;
    document.head.append(variantStyle);

    const button = document.createElement("button");
    button.className = "cart-fab";
    button.type = "button";
    button.id = "order-cart";
    button.innerHTML = `<span data-i18n="cart">السلة</span> <span class="cart-count">0</span>`;
    document.body.append(button);

    dialog = document.createElement("dialog");
    dialog.className = "cart-dialog";
    dialog.innerHTML = `<form class="cart-content" id="checkout-form"><div class="cart-header"><h2 data-i18n="title">طلبك من أونه سوشي</h2><button class="cart-close" type="button" aria-label="إغلاق">×</button></div><div class="cart-lines"></div><div class="cart-total"><span data-i18n="total">الإجمالي</span><strong></strong></div>    <div class="checkout-message" role="status" aria-live="polite"></div></form>`;
    document.body.append(dialog);
    cartList = dialog.querySelector(".cart-lines");
    totalLabel = dialog.querySelector(".cart-total strong");
    statusLabel = dialog.querySelector(".checkout-message");

    const form = dialog.querySelector("form");
    button.addEventListener("click", () => { renderCart(); dialog.showModal(); });
    dialog.querySelector(".cart-close").addEventListener("click", () => dialog.close());
    cartList.addEventListener("input", (event) => {
      const line = event.target.closest(".cart-line");
      const item = line && cart.get(line.dataset.id);
      if (!item) return;
      if (event.target.matches("[data-note]")) {
        item.note = event.target.value.slice(0, 300);
        return;
      }
      if (event.target.matches("[data-quantity]")) {
        item.quantity = Math.max(1, Math.min(30, Number(event.target.value) || 1));
        renderCart();
      }
    });
    cartList.addEventListener("click", (event) => {
      const step=event.target.closest("[data-step]");
      if(step){
        const line=step.closest(".cart-line"),item=cart.get(line.dataset.id);
        const index=[...cartList.children].indexOf(line);
        item.quantity=Math.max(1,Math.min(30,item.quantity+Number(step.dataset.step)));
        renderCart();
        cartList.children[index].querySelector('[data-step="'+step.dataset.step+'"]').focus();
        return;
      }
      const remove = event.target.closest("[data-remove]");
      if (!remove) return;
      cart.delete(remove.dataset.remove);
      renderCart();
    });
    form.addEventListener("submit", event => event.preventDefault());
    updateCartButton();
    applyLanguage();
    new MutationObserver(applyLanguage).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }

  function renderCart() {
    cartList.innerHTML = [...cart.entries()].map(([cartId, item]) => `<div class="cart-line" data-id="${escapeHtml(cartId)}"><img src="${escapeHtml(item.image)}" alt=""><div><div class="cart-line-name">${escapeHtml(item.name)}</div><div class="cart-line-price">${Number(item.price).toFixed(2)} ${t("perPiece")} · <button type="button" data-remove="${escapeHtml(cartId)}" style="border:0;background:none;color:#a44949;padding:0;font:inherit">${t("remove")}</button></div></div><div class="cart-step"><button type="button" data-step="-1" aria-label="−">−</button><input data-quantity type="number" inputmode="numeric" min="1" max="30" value="${item.quantity}" aria-label="${t("quantity")} ${escapeHtml(item.name)}"><button type="button" data-step="1" aria-label="+">+</button></div><textarea aria-label="${t("note")}" data-note maxlength="300" placeholder="${t("note")}">${escapeHtml(item.note)}</textarea></div>`).join("");
    const total = [...cart.values()].reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    dialog.dispatchEvent(new Event("cartchange"));
    totalLabel.textContent = `${total.toFixed(2)} AED`;

    updateCartButton();
  }

  function updateCartButton() {
    const button = document.getElementById("order-cart");
    const count = [...cart.values()].reduce((sum, item) => sum + item.quantity, 0);
    button.querySelector(".cart-count").textContent = count;
    button.classList.toggle("visible", count > 0);
  }

  function addProduct(product, variant) {
    if (!product || product.available === false || product.deleted) return;
    const cartId = variant ? `${product.id}::${variant.id}` : product.id;
    const existing = cart.get(cartId);
    if (existing) existing.quantity = Math.min(30, existing.quantity + 1);
    else cart.set(cartId, { id: product.id, variantId: variant?.id || null, name: variant ? `${product.name} - ${variantName(variant.name)}` : product.name, price: variant?.price ?? product.price, image: product.image, quantity: 1, note: "" });
    updateCartButton();
  }

  function wireProducts() {
    const grid = document.querySelector(".menu-grid");
    if (!grid) return;
    products = window.awnaMenuProducts || [];
    grid.querySelectorAll(".dish-card").forEach((card) => {
      if (card.querySelector(".add-order")) return;
      const image = card.querySelector("img");
      const id = card.dataset.productId || image?.getAttribute("src")?.split("/").pop().replace(/\.[^.]+$/, "");
      const product = products.find((item) => item.id === id);
      if (!product) return;
      const variants = Array.isArray(product.variants) ? product.variants : [];
      let variantSelect = card.querySelector(".menu-variant");
      if (variants.length && !variantSelect) {
        variantSelect = document.createElement("select");
        variantSelect.className = "menu-variant";
        variantSelect.dataset.productName = product.name;
        variantSelect.setAttribute("aria-label", `${t("chooseVariant")} ${product.name}`);
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = t("chooseVariant");
        placeholder.selected = true;
        placeholder.disabled = true;
        variantSelect.append(placeholder);
        variants.forEach((variant) => {
          const option = document.createElement("option");
          option.value = variant.id;
          option.dataset.arName = variant.name;
          option.dataset.enName = variantTranslations[variant.name] || variant.name;
          option.dataset.price = String(variant.price);
          option.textContent = `${variantName(variant.name)} · ${formatPrice(variant.price)} AED`;
          variantSelect.append(option);
        });
        card.querySelector(".dish-title-line")?.after(variantSelect);
      }
      const add = document.createElement("button");
      add.className = "add-order";
      add.type = "button";
      add.textContent = t("addToCart");
      add.addEventListener("click", () => {
        const variant = variantSelect ? variants.find((item) => item.id === variantSelect.value) : null;
        if (variantSelect && !variant) {
          variantSelect.setCustomValidity(t("chooseVariant"));
          variantSelect.reportValidity();
          variantSelect.focus();
          return;
        }
        variantSelect?.setCustomValidity("");
        addProduct(product, variant);
      });
      variantSelect?.addEventListener("change", () => {
        variantSelect.setCustomValidity("");
        const selected = variants.find((item) => item.id === variantSelect.value);
        const price = card.querySelector(".dish-price");
        if (selected && price) price.textContent = `${formatPrice(selected.price)} AED`;
      });
      card.querySelector(".dish-info")?.append(add);
    });
  }

  buildUI();
  if (!window.awnaWalletPayment) statusLabel.textContent = "تعذر تحميل الدفع / Checkout unavailable";
  window.awnaWalletPayment?.(dialog, () => [...cart.values()].map(({id, name, variantId, quantity, note}) => ({id, name, variantId, quantity, note})));
  window.addEventListener("awna:menu-ready", (event) => { products = event.detail.products; wireProducts(); });
  if (window.awnaMenuProducts) wireProducts();
})();
