const form = document.getElementById("dish-form");
const status = document.getElementById("status");
const itemsContainer = document.getElementById("items");
const search = document.getElementById("search");
const filter = document.getElementById("filter");
const names = { sushi: "سوشي", ramen: "رامن", salad: "سلطات", sides: "أطباق جانبية", drink: "مشروبات" };
let items = [];
let defaults = null;
let editing = null;

function message(text) {
  status.textContent = text;
}

function resetForm() {
  editing = null;
  form.reset();
  document.getElementById("form-title").textContent = "إضافة صنف";
  document.getElementById("save").textContent = "إضافة الصنف";
  document.getElementById("cancel").hidden = true;
}

function persist(next, success) {
  try {
    AwnaMenu.save(next);
    items = next;
    render();
    message(success);
    return true;
  } catch (error) {
    message("تعذر حفظ التغييرات. تأكد من إتاحة مساحة التخزين في المتصفح وصحة البيانات.");
    return false;
  }
}

function render() {
  itemsContainer.replaceChildren();
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  items.forEach((item, index) => {
    if (filter.value !== "all" && filter.value !== item.category) return;
    if (query && ![item.name, item.description, item.price, item.notes].join(" ").toLowerCase().includes(query)) return;
    visible++;
    const row = document.createElement("article");
    row.className = "item";
    const details = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = item.name;
    const text = document.createElement("p");
    text.textContent = [names[item.category], item.price].filter(Boolean).join(" · ");
    const availability = document.createElement("p");
    availability.textContent = item.available ? "متوفر" : "غير متوفر";
    if (!item.available) availability.className = "unavailable";
    details.append(title, text, availability);
    const actions = document.createElement("div");
    actions.className = "actions";
    function action(label, handler, className = "secondary") {
      const button = document.createElement("button");
      button.type = "button";
      button.className = className;
      button.textContent = label;
      button.setAttribute("aria-label", label + " " + item.name);
      button.addEventListener("click", handler);
      actions.append(button);
    }
    action("تعديل", () => {
      editing = index;
      for (const field of ["name", "category", "price", "description", "image", "notes"]) form.elements[field].value = item[field];
      form.elements.available.checked = item.available;
      document.getElementById("form-title").textContent = "تعديل الصنف";
      document.getElementById("save").textContent = "حفظ التعديل";
      document.getElementById("cancel").hidden = false;
      form.elements.name.focus();
    });
    action(item.available ? "جعله غير متوفر" : "جعله متوفراً", () => {
      const next = items.slice();
      next[index] = { ...item, available: !item.available };
      if (persist(next, "تم تحديث حالة الصنف.")) resetForm();
    });
    action("حذف", () => {
      if (!confirm("هل تريد حذف «" + item.name + "»؟")) return;
      if (persist(items.filter((_, i) => i !== index), "تم حذف الصنف.")) resetForm();
    }, "danger");
    row.append(details, actions);
    itemsContainer.append(row);
  });
  document.getElementById("count").textContent = `${visible} من ${items.length} صنف`;
  document.getElementById("empty").hidden = visible !== 0;
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const item = {};
  for (const field of ["name", "category", "price", "description", "image", "notes"]) item[field] = form.elements[field].value.trim();
  item.available = form.elements.available.checked;
  if (!item.name || !AwnaMenu.validImage(item.image)) {
    message("أدخل اسم الصنف ومسار صورة محلياً صحيحاً دون روابط أو ..");
    return;
  }
  const next = items.slice();
  if (editing === null) next.push(item);
  else next[editing] = item;
  if (persist(next, "تم حفظ الصنف في هذا المتصفح.")) resetForm();
});
document.getElementById("cancel").addEventListener("click", resetForm);
search.addEventListener("input", render);
filter.addEventListener("change", render);

document.getElementById("restore").addEventListener("click", () => {
  if (!defaults) {
    message("تعذر تحميل المنيو الأصلي. تحقق من اتصال الموقع ثم أعد تحميل الصفحة.");
    return;
  }
  if (!confirm("هل تريد استعادة المنيو الأصلي وحذف تعديلات هذا المتصفح؟")) return;
  try {
    localStorage.removeItem(AwnaMenu.key);
    items = defaults.map(item => ({ ...item }));
    resetForm();
    render();
    message("تمت استعادة المنيو الأصلي في هذا المتصفح.");
  } catch (error) {
    message("تعذرت استعادة المنيو لأن تخزين المتصفح غير متاح.");
  }
});

document.getElementById("export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ version: 1, items }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "awna-menu-backup.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.getElementById("import").addEventListener("change", async event => {
  const input = event.currentTarget;
  const file = input.files[0];
  if (!file) return;
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error("File too large");
    const imported = AwnaMenu.parse(await file.text());
    if (confirm("هل تريد استبدال المنيو الحالي بالنسخة الاحتياطية؟") && persist(imported, "تم استيراد النسخة الاحتياطية.")) resetForm();
  } catch (error) {
    message("ملف النسخة الاحتياطية غير صالح أو كبير جداً. لم تتغير القائمة.");
  } finally {
    input.value = "";
  }
});

window.addEventListener("storage", event => {
  if (event.key !== AwnaMenu.key && event.key !== null) return;
  try {
    items = AwnaMenu.read() ?? defaults ?? [];
    resetForm();
    render();
    message("تغير المنيو في نافذة أخرى؛ تم تحديث القائمة وإلغاء أي تعديل غير محفوظ.");
  } catch (error) {
    message("تعذر قراءة المنيو من التخزين. أعد تحميل الصفحة قبل إجراء التعديلات.");
  }
});

async function initialize() {
  const controls = document.querySelectorAll("main button, main input, main select, main textarea");
  controls.forEach(control => control.disabled = true);
  let saved = null;
  try {
    saved = AwnaMenu.read();
  } catch (error) {
    message("تعذر قراءة التخزين المحلي أو بياناته غير صالحة. راجع إعدادات المتصفح أو استورد نسخة احتياطية.");
  }
  try {
    const response = await fetch("menu.html");
    if (!response.ok) throw new Error("Menu unavailable");
    const document = new DOMParser().parseFromString(await response.text(), "text/html");
    const original = AwnaMenu.original(document);
    if (!original.length || !AwnaMenu.validItems(original)) throw new Error("Invalid original menu");
    defaults = original;
  } catch (error) {
    message("تعذر تحميل المنيو الأصلي. افتح الصفحة عبر الموقع وتحقق من الاتصال.");
  }
  if (saved !== null || defaults) {
    items = saved ?? defaults.map(item => ({ ...item }));
    render();
    controls.forEach(control => control.disabled = false);
  } else {
    message("تعذر تحميل المنيو. افتح الصفحة عبر الموقع وتحقق من التخزين والاتصال.");
  }
}
initialize();
