(() => {
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const cart = new Map();
  let products = [];
  let dialog;
  let cartList;
  let totalLabel;
  let statusLabel;
  let checkoutButton;

  function buildUI() {
    if (document.getElementById("order-cart")) return;
    const style = document.createElement("style");
    style.textContent = `.add-order{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;margin-top:11px;padding:10px;border:0;border-radius:4px;background:#4a2640;color:#fff;font:500 10px inherit;cursor:pointer}.add-order:hover{background:#633858}.cart-fab{position:fixed;z-index:60;bottom:18px;left:18px;display:none;align-items:center;gap:9px;padding:12px 16px;border:0;border-radius:4px;background:#d96b58;color:white;font:600 11px inherit;box-shadow:0 6px 24px #30272d30;cursor:pointer}.cart-fab.visible{display:flex}.cart-count{display:grid;place-items:center;min-width:20px;height:20px;padding:0 4px;border-radius:50%;background:#fff;color:#4a2640;font:700 10px "DM Sans",sans-serif}.cart-dialog{width:min(560px,calc(100% - 24px));max-height:min(90vh,820px);padding:0;border:1px solid #e6dce1;border-radius:7px;background:#fffdfb;color:#30272d;font-family:"Readex Pro",sans-serif}.cart-dialog::backdrop{background:#30272d99;backdrop-filter:blur(3px)}.cart-content{padding:20px}.cart-header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e9e1e4;padding-bottom:13px}.cart-header h2{margin:0;font-size:18px}.cart-close{border:0;background:none;color:#4a2640;font-size:24px;cursor:pointer}.cart-lines{display:grid;gap:10px;max-height:34vh;overflow:auto;padding:14px 0}.cart-line{display:grid;grid-template-columns:52px minmax(0,1fr) 64px;gap:10px;padding-bottom:11px;border-bottom:1px solid #eee8eb}.cart-line img{width:52px;height:52px;object-fit:contain;background:#f2cdde;border-radius:3px}.cart-line-name{font-size:11px;font-weight:600}.cart-line-price{margin-top:4px;color:#847780;font:10px "DM Sans",sans-serif}.cart-line input,.cart-line textarea,.checkout-form input{width:100%;min-width:0;border:1px solid #e9e1e4;border-radius:3px;background:#fff;padding:8px;font:10px inherit;color:#30272d}.cart-line input[type=number]{height:33px;text-align:center}.cart-line textarea{grid-column:2/4;min-height:44px;resize:vertical}.checkout-form{display:grid;grid-template-columns:1fr 1fr;gap:9px}.checkout-form label{display:grid;gap:5px;font-size:9px;color:#6b5c65}.checkout-form input{height:37px}.checkout-form .wide{grid-column:1/-1}.cart-total{display:flex;justify-content:space-between;padding:13px 0;border-top:1px solid #e9e1e4;font-size:12px;font-weight:600}.cart-total strong{font:700 14px "DM Sans",sans-serif;direction:ltr}.checkout-submit{width:100%;min-height:44px;border:0;border-radius:4px;background:#4a2640;color:white;font-size:11px;font-weight:600;cursor:pointer}.checkout-submit:disabled{opacity:.55;cursor:not-allowed}.checkout-message{min-height:17px;margin:9px 0;color:#a44949;font-size:9px;text-align:center}.cart-hint{margin:9px 0 0;color:#847780;font-size:8px;line-height:1.7}@media(max-width:480px){.cart-content{padding:15px}.checkout-form{grid-template-columns:1fr}.checkout-form .wide{grid-column:auto}.cart-line{grid-template-columns:44px minmax(0,1fr) 54px}.cart-line img{width:44px;height:44px}.cart-fab{bottom:12px;left:12px}}`;
    document.head.append(style);

    const button = document.createElement("button");
    button.className = "cart-fab";
    button.type = "button";
    button.id = "order-cart";
    button.innerHTML = `السلة <span class="cart-count">0</span>`;
    document.body.append(button);

    dialog = document.createElement("dialog");
    dialog.className = "cart-dialog";
    dialog.innerHTML = `<form class="cart-content" id="checkout-form"><div class="cart-header"><h2>طلبك من أونه سوشي</h2><button class="cart-close" type="button" aria-label="إغلاق">×</button></div><div class="cart-lines"></div><div class="checkout-form"><label>الاسم<input name="name" autocomplete="name" required maxlength="80"></label><label>رقم الهاتف<input name="phone" type="tel" autocomplete="tel" required minlength="8" maxlength="18" placeholder="05xxxxxxxx"></label><label class="wide">البريد الإلكتروني<input name="email" type="email" autocomplete="email" required></label></div><div class="cart-total"><span>الإجمالي</span><strong></strong></div><div class="checkout-message" role="status" aria-live="polite"></div><button class="checkout-submit" type="submit">المتابعة للدفع الإلكتروني</button><p class="cart-hint">سيُفتح الدفع الآمن لدى Ziina. لا ندخل بيانات البطاقة في هذا الموقع.</p></form>`;
    document.body.append(dialog);
    dialog.querySelector(".cart-hint").textContent = "سيُفتح الدفع الآمن لدى Ziina. لا ندخل بيانات البطاقة في هذا الموقع.";
    cartList = dialog.querySelector(".cart-lines");
    totalLabel = dialog.querySelector(".cart-total strong");
    statusLabel = dialog.querySelector(".checkout-message");
    checkoutButton = dialog.querySelector(".checkout-submit");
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
      const remove = event.target.closest("[data-remove]");
      if (!remove) return;
      cart.delete(remove.dataset.remove);
      renderCart();
    });
    form.addEventListener("submit", submitOrder);
    updateCartButton();
  }

  function renderCart() {
    cartList.innerHTML = [...cart.values()].map((item) => `<div class="cart-line" data-id="${escapeHtml(item.id)}"><img src="${escapeHtml(item.image)}" alt=""><div><div class="cart-line-name">${escapeHtml(item.name)}</div><div class="cart-line-price">${Number(item.price).toFixed(2)} AED لكل قطعة · <button type="button" data-remove="${escapeHtml(item.id)}" style="border:0;background:none;color:#a44949;padding:0;font:inherit">حذف</button></div></div><input data-quantity type="number" inputmode="numeric" min="1" max="30" value="${item.quantity}" aria-label="الكمية ${escapeHtml(item.name)}"><textarea data-note maxlength="300" placeholder="ملاحظة للصنف، مثل: جبن زيادة">${escapeHtml(item.note)}</textarea></div>`).join("");
    const total = [...cart.values()].reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    totalLabel.textContent = `${total.toFixed(2)} AED`;
    checkoutButton.disabled = cart.size === 0;
    updateCartButton();
  }

  function updateCartButton() {
    const button = document.getElementById("order-cart");
    const count = [...cart.values()].reduce((sum, item) => sum + item.quantity, 0);
    button.querySelector(".cart-count").textContent = count;
    button.classList.toggle("visible", count > 0);
  }

  function addProduct(product) {
    if (!product || product.available === false || product.deleted) return;
    const existing = cart.get(product.id);
    if (existing) existing.quantity = Math.min(30, existing.quantity + 1);
    else cart.set(product.id, { id: product.id, name: product.name, price: product.price, image: product.image, quantity: 1, note: "" });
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
      const add = document.createElement("button");
      add.className = "add-order";
      add.type = "button";
      add.textContent = "أضف للسلة +";
      add.addEventListener("click", () => addProduct(product));
      card.querySelector(".dish-info")?.append(add);
    });
  }

  async function submitOrder(event) {
    event.preventDefault();
    statusLabel.textContent = "";
    const supabase = window.awnaSupabase;
    if (!supabase) {
      statusLabel.textContent = "الدفع الإلكتروني غير مهيأ بعد. يلزم إعداد مشروع Supabase ومفاتيحه.";
      return;
    }
    const form = event.currentTarget;
    const body = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      items: [...cart.values()].map((item) => ({ id: item.id, quantity: item.quantity, note: item.note })),
    };
    checkoutButton.disabled = true;
    checkoutButton.textContent = "جارٍ تجهيز الدفع...";
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", { body });
      if (error || !data?.checkoutUrl) throw new Error(data?.error || "تعذر بدء الدفع");
      sessionStorage.setItem("awna-last4", body.phone.replace(/\D/g, "").slice(-4));
      location.assign(data.checkoutUrl);
    } catch (error) {
      statusLabel.textContent = error.message || "تعذر الاتصال بخدمة الدفع";
      checkoutButton.disabled = false;
      checkoutButton.textContent = "المتابعة للدفع الإلكتروني";
    }
  }

  buildUI();
  window.addEventListener("awna:menu-ready", (event) => { products = event.detail.products; wireProducts(); });
  if (window.awnaMenuProducts) wireProducts();
})();
