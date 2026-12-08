(() => {
  const supabase = window.awnaSupabase;
  const orderPanel = document.querySelector(".orders");
  if (!orderPanel) return;

  const styles = document.createElement("style");
  styles.textContent = `.admin-connection{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-right:auto}.admin-connection input{width:145px;height:31px;border:1px solid #e9e1e4;border-radius:4px;padding:0 8px;font-size:9px}.admin-connection button{height:31px;padding:0 10px;border:0;border-radius:4px;background:#4a2640;color:white;font-size:9px;cursor:pointer}.admin-connection .admin-message{width:100%;color:#847780;font-size:8px}.qr-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.qr-tools select,.qr-tools input{height:35px;border:1px solid #e9e1e4;border-radius:4px;padding:0 8px;font:10px inherit}.qr-tools input{width:130px}.qr-stage{display:grid;place-items:center;min-height:190px;margin:12px 0;background:#f8f4f1;border:1px dashed #e2d7de}.qr-stage canvas,.qr-stage img{width:160px!important;height:160px!important;image-rendering:pixelated}.qr-layout{display:grid;grid-template-columns:1fr 190px;gap:15px;align-items:center;padding:16px}.qr-help{color:#847780;font-size:9px;line-height:1.9}.qr-download{min-height:34px;padding:0 10px;border:1px solid #4a2640;border-radius:4px;background:white;color:#4a2640;font-size:9px;cursor:pointer}@media(max-width:600px){.admin-connection{width:100%;margin:5px 0 0}.admin-connection input{flex:1;min-width:110px}.qr-layout{grid-template-columns:1fr}.qr-stage{grid-row:1}}`;
  document.head.append(styles);

  const head = orderPanel.querySelector(".panel-head");
  const connection = document.createElement("form");
  connection.className = "admin-connection";
  connection.innerHTML = `<input name="email" type="email" autocomplete="username" placeholder="بريد المشرف" aria-label="بريد المشرف" required><input name="password" type="password" autocomplete="current-password" placeholder="كلمة المرور" aria-label="كلمة مرور المشرف" required><button type="submit">دخول المشرف</button><button type="button" class="logout" hidden>خروج</button><span class="admin-message" role="status"></span>`;
  head.append(connection);
  const connectionMessage = connection.querySelector(".admin-message");
  const loginButton = connection.querySelector("button[type=submit]");
  const logoutButton = connection.querySelector(".logout");
  const loginInputs = [...connection.querySelectorAll("input")];

  if (!supabase) {
    connectionMessage.textContent = "إعداد Supabase مطلوب لتشغيل الطلبات الحقيقية؛ بيانات المعاينة الحالية غير حية.";
  } else {
    connection.addEventListener("submit", async (event) => {
      event.preventDefault();
      connectionMessage.textContent = "جارٍ تسجيل الدخول...";
      const { error } = await supabase.auth.signInWithPassword({ email: connection.elements.email.value.trim(), password: connection.elements.password.value });
      connectionMessage.textContent = error ? "تعذر الدخول؛ تحقق من الحساب وصلاحيته كمشرف." : "تم تسجيل الدخول";
    });
    logoutButton.addEventListener("click", () => supabase.auth.signOut());
    supabase.auth.onAuthStateChange((event, session) => {
      const signedIn = Boolean(session);
      loginInputs.forEach((input) => { input.hidden = signedIn; input.required = !signedIn; });
      loginButton.hidden = signedIn;
      logoutButton.hidden = !signedIn;
      if (signedIn) {
        window.dispatchEvent(new CustomEvent("awna:admin-authenticated"));
        loadOrders();
        loadRatings();
        if (!refreshTimer) refreshTimer = window.setInterval(loadOrders, 12000);
      } else if (event === "SIGNED_OUT") {
        window.clearInterval(refreshTimer);
        refreshTimer = null;
        knownOrderIds = null;
        connectionMessage.textContent = "تم تسجيل الخروج";
        showOrders([]);
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        loginInputs.forEach((input) => { input.hidden = true; input.required = false; });
        loginButton.hidden = true;
        logoutButton.hidden = false;
        loadOrders();
        loadRatings();
        window.dispatchEvent(new CustomEvent("awna:admin-authenticated"));
      }
    });
  }

  const searchOld = document.getElementById("search");
  const search = supabase ? searchOld.cloneNode(true) : searchOld;
  if (supabase) searchOld.replaceWith(search);
  const bodyOld = document.getElementById("orders-body");
  const body = supabase ? bodyOld.cloneNode(false) : bodyOld;
  if (supabase) bodyOld.replaceWith(body);
  const empty = document.getElementById("empty");
  let orders = [];
  let refreshTimer = null;

  function showOrders(rows) {
    orders = rows;
    renderOrders();
  }
  function renderOrders() {
    const query = search.value.trim().toLocaleLowerCase("ar");
    const rows = orders.filter((order) => `${order.order_code} ${order.customer_name} ${order.customer_phone}`.toLocaleLowerCase("ar").includes(query));
    body.innerHTML = rows.map((order) => {
      const items = (order.order_items || []).map((item) => `${escapeHtml(item.product_name)} × ${item.quantity}${item.note ? ` <small class="sub">ملاحظة: ${escapeHtml(item.note)}</small>` : ""}`).join("، ");
      const status = order.status;
      const options = [["new","جديد"],["preparing","قيد التحضير"],["ready","جاهز"],["completed","مكتمل"],["cancelled","ملغي"]];
      return `<tr><td class="id">طلب ${escapeHtml(order.order_code)}</td><td>${escapeHtml(order.customer_name)}<div class="sub">${escapeHtml(order.customer_phone)}</div></td><td>${items || "—"}</td><td>${new Intl.DateTimeFormat("ar-AE", { hour:"2-digit", minute:"2-digit" }).format(new Date(order.created_at))}</td><td>${Number(order.total).toFixed(2)} AED</td><td><select class="status" data-id="${escapeHtml(order.id)}" data-state="${status}" aria-label="حالة الطلب ${escapeHtml(order.order_code)}">${options.map(([value,label]) => `<option value="${value}"${value === status ? " selected" : ""}>${label}</option>`).join("")}</select>${status === "new" || status === "preparing" ? ` <button type="button" class="ready-btn" data-id="${escapeHtml(order.id)}">تم التجهيز</button>` : ""}</td></tr>`;
    }).join("");
    empty.hidden = rows.length > 0;
    empty.textContent = rows.length ? "" : "لا توجد طلبات بعد، أو لا توجد نتائج مطابقة.";
    const preparing = orders.filter((order) => order.status === "preparing").length;
    const ready = orders.filter((order) => order.status === "ready").length;
    document.getElementById("preparing").textContent = new Intl.NumberFormat("ar").format(preparing);
    document.getElementById("ready").textContent = new Intl.NumberFormat("ar").format(ready);
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
  let audioContext = null;
  let knownOrderIds = null;
  function unlockAudio() {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    audioContext.resume().catch(() => {});
  }
  function playNewOrderChime() {
    if (!audioContext || audioContext.state !== "running") return;
    const start = audioContext.currentTime;
    [660, 880, 1100].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator(), gain = audioContext.createGain(), time = start + index * 0.22;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.3, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(time); oscillator.stop(time + 0.2);
    });
  }
  document.addEventListener("pointerdown", unlockAudio, { once: true });
  connection.addEventListener("submit", unlockAudio);

  async function loadOrders() {
    const { data, error } = await supabase.functions.invoke("admin-orders", { body: { action: "list" } });
    if (error || data?.error) { connectionMessage.textContent = data?.error || "تعذر تحميل الطلبات"; return; }
    const incoming = data.orders || [];
    const currentIds = new Set(incoming.map((order) => order.id));
    if (knownOrderIds && incoming.some((order) => !knownOrderIds.has(order.id))) playNewOrderChime();
    knownOrderIds = currentIds;
    showOrders(incoming);
    connectionMessage.textContent = `متصل · ${orders.length} طلب`;
  }
  async function loadRatings() {
    const { data } = await supabase.functions.invoke("admin-orders", { body: { action: "stats" } });
    const metric = document.querySelector(".quick");
    const ratingRow = [...metric.querySelectorAll(".pop")].find((item) => item.textContent.includes("تقييم العملاء"));
    if (ratingRow && data?.average) ratingRow.querySelector("strong").textContent = `${data.average.toFixed(1)} / 5 · ${data.count}`;
  }

  if (supabase) search.addEventListener("input", renderOrders);
  if (supabase) body.addEventListener("change", async (event) => {
    const select = event.target.closest("select.status");
    if (!select) return;
    select.disabled = true;
    const { data, error } = await supabase.functions.invoke("admin-orders", { body: { action: "update-status", orderId: select.dataset.id, status: select.value } });
    if (error || data?.error) connectionMessage.textContent = data?.error || "تعذر حفظ الحالة";
    await loadOrders();
  });

  if (supabase) body.addEventListener("click", async (event) => {
    const button = event.target.closest("button.ready-btn");
    if (!button) return;
    button.disabled = true;
    const { data, error } = await supabase.functions.invoke("admin-orders", { body: { action: "update-status", orderId: button.dataset.id, status: "ready" } });
    if (error || data?.error) connectionMessage.textContent = data?.error || "تعذر حفظ الحالة";
    await loadOrders();
  });

  const qrPanel = document.createElement("section");
  qrPanel.className = "panel";
  qrPanel.style.marginTop = "14px";
  qrPanel.innerHTML = `<div class="panel-head"><div><h2>QR تتبع الطلب عند البوث</h2><div class="hint">العميل يمسحه بعد الطلب ليتابع رقمه ويصله التنبيه عند الجاهزية</div></div></div><div class="qr-layout"><div><div class="qr-tools"><button class="qr-download" id="qr-download" type="button">تنزيل QR</button></div><p class="qr-help" id="qr-help">يمسح العميل الرمز، ثم يدخل رقم الطلب المتسلسل وآخر ٤ أرقام من هاتفه.</p></div><div class="qr-stage" id="qr-stage" aria-label="رمز QR"></div></div>`;
  orderPanel.after(qrPanel);
  const stage = qrPanel.querySelector("#qr-stage");
  function renderQr() {
    stage.replaceChildren();
    if (!window.QRCode) { stage.textContent = "تعذر تحميل مولّد QR"; return; }
    const url = new URL("track.html", location.href);
    new QRCode(stage, { text: url.href, width: 160, height: 160, colorDark: "#4a2640", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
  }
  qrPanel.querySelector("#qr-download").addEventListener("click", () => {
    const image = stage.querySelector("img");
    const canvas = stage.querySelector("canvas");
    const url = image?.src || canvas?.toDataURL("image/png");
    if (!url) return;
    const link = document.createElement("a"); link.href = url; link.download = "awna-order-tracking-qr.png"; link.click();
  });
  renderQr();
})();
