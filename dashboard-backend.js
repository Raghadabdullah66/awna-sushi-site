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
        if (!refreshTimer) refreshTimer = window.setInterval(() => { loadOrders(); loadRatings(); }, 6000);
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
      return `<tr><td class="id">طلب ${escapeHtml(order.order_code)}</td><td>${escapeHtml(order.customer_name)}<div class="sub">${escapeHtml(order.customer_phone)}</div></td><td>${items || "—"}</td><td>${new Intl.DateTimeFormat("ar-AE", { hour:"2-digit", minute:"2-digit" }).format(new Date(order.created_at))}</td><td>${Number(order.total).toFixed(2)} AED</td><td><select class="status" data-id="${escapeHtml(order.id)}" data-state="${status}" aria-label="حالة الطلب ${escapeHtml(order.order_code)}">${options.map(([value,label]) => `<option value="${value}"${value === status ? " selected" : ""}>${label}</option>`).join("")}</select>${status === "new" || status === "preparing" ? ` <button type="button" class="ready-btn" data-id="${escapeHtml(order.id)}">تم التجهيز</button>` : ""} <button type="button" class="delete-btn" data-id="${escapeHtml(order.id)}" aria-label="حذف الطلب ${escapeHtml(order.order_code)}" style="background:#fff0f0;color:#b42318;border:1px solid #f1b5b0;border-radius:8px;padding:4px 10px;cursor:pointer">حذف</button></td></tr>`;
    }).join("");
    empty.hidden = rows.length > 0;
    empty.textContent = rows.length ? "" : "لا توجد طلبات بعد، أو لا توجد نتائج مطابقة.";
    const preparing = orders.filter((order) => order.status === "preparing").length;
    const ready = orders.filter((order) => order.status === "ready").length;
    document.getElementById("preparing").textContent = new Intl.NumberFormat("ar").format(preparing);
    document.getElementById("ready").textContent = new Intl.NumberFormat("ar").format(ready);
    const done = orders.filter((order) => order.status === "completed").length;
    const doneEl = document.getElementById("done");
    if (doneEl) doneEl.textContent = new Intl.NumberFormat("ar").format(done);
    updateOverview();
  }
  function updateOverview() {
    const valid = orders.filter((order) => order.status !== "cancelled");
    const dayKey = (date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const today = new Date();
    const todayOrders = valid.filter((order) => dayKey(new Date(order.created_at)) === dayKey(today));
    const sales = todayOrders.reduce((sum, order) => sum + Number(order.total), 0);
    const fmt = (value) => Number(value.toFixed(2)).toLocaleString("en");
    const waiting = orders.filter((order) => order.status === "new").length;
    document.getElementById("m-sales").textContent = fmt(sales);
    document.getElementById("m-sales-note").textContent = todayOrders.length ? `${todayOrders.length} طلب اليوم` : "لا توجد مبيعات بعد";
    document.getElementById("m-new").textContent = waiting;
    document.getElementById("m-new-note").textContent = `${waiting} بانتظار التأكيد`;
    document.getElementById("m-avg").textContent = fmt(todayOrders.length ? sales / todayOrders.length : 0);

    const counts = new Map();
    const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
    valid.filter((order) => new Date(order.created_at) >= weekStart).forEach((order) => {
      (order.order_items || []).forEach((item) => counts.set(item.product_name, (counts.get(item.product_name) || 0) + item.quantity));
    });
    const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 4);
    document.getElementById("popular").innerHTML = top.length
      ? top.map(([name, qty]) => `<div class="pop"><span>${escapeHtml(name)}</span><strong>${qty}</strong></div>`).join("")
      : `<div class="pop"><span>لا توجد طلبات بعد</span><strong>0</strong></div>`;

    const scale = (values) => { const max = Math.max(...values); return values.map((value) => max ? Math.round(150 - 112 * value / max) : 150); };
    const dayNames = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    const days = Array.from({ length: 7 }, (_, index) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index));
    const daily = days.map((day) => valid.filter((order) => dayKey(new Date(order.created_at)) === dayKey(day)).reduce((sum, order) => sum + Number(order.total), 0));
    const weekly = [3, 2, 1, 0].map((back) => {
      const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 - back * 7);
      const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7);
      return valid.filter((order) => { const at = new Date(order.created_at); return at >= from && at < to; }).reduce((sum, order) => sum + Number(order.total), 0);
    });
    if (typeof charts !== "undefined") {
      const sorted = [...todayOrders].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).slice(-12);
      let running = todayOrders.filter((order) => !sorted.includes(order)).reduce((sum, order) => sum + Number(order.total), 0);
      const cumulative = sorted.map((order) => (running += Number(order.total)));
      charts.today.v = cumulative.map((value) => Number(value.toFixed(2)));
      charts.today.labels = sorted.map((order) => `#${order.order_number ?? order.order_code}`);
      charts.today.y = sorted.length ? scale(cumulative) : [150];
      charts.week.v = daily.map((value) => Number(value.toFixed(2)));
      charts.month.v = weekly.map((value) => Number(value.toFixed(2)));
      charts.week.y = scale(daily);
      charts.week.labels = days.map((day) => dayNames[day.getDay()]);
      charts.month.y = scale(weekly);
      document.querySelector("[data-period][aria-pressed=true]")?.click();
    }
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
  let audioContext = null;
  let knownOrderIds = null;
  function unlockAudio() {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    audioContext.resume().catch(() => {});
    const silent = audioContext.createBuffer(1, 1, 22050), source = audioContext.createBufferSource();
    source.buffer = silent; source.connect(audioContext.destination); source.start(0);
    if (soundButton) soundButton.textContent = audioContext.state === "running" ? "🔔 الصوت مفعّل" : "🔕 اضغطي لتفعيل الصوت";
  }
  function playNewOrderChime() {
    if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
    if (!audioContext) return;
    audioContext.resume().catch(() => {});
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
  const soundButton = document.createElement("button");
  soundButton.type = "button";
  soundButton.textContent = "🔕 اضغطي لتفعيل الصوت";
  soundButton.addEventListener("click", () => { unlockAudio(); playNewOrderChime(); });
  connection.append(soundButton);
  ["pointerdown", "touchend", "click", "keydown"].forEach((name) => document.addEventListener(name, () => { if (!audioContext || audioContext.state !== "running") unlockAudio(); }, { passive: true }));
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
    if (ratingRow) ratingRow.querySelector("strong").textContent = data?.average ? `${data.average.toFixed(1)} / 5 · ${data.count}` : "0 / 5";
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
    const del = event.target.closest("button.delete-btn");
    if (!del) return;
    if (!confirm("حذف هذا الطلب نهائيًا؟")) return;
    del.disabled = true;
    const { data, error } = await supabase.functions.invoke("admin-orders", { body: { action: "delete-order", orderId: del.dataset.id } });
    if (error || data?.error) connectionMessage.textContent = data?.error || "تعذر حذف الطلب";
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

})();
