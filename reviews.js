(() => {
  const section = document.getElementById("reviews");
  if (!section) return;

  const stars = (n) => "\u2605".repeat(n) + "\u2606".repeat(5 - n);
  const el = (tag, css, text) => {
    const node = document.createElement(tag);
    if (css) node.style.cssText = css;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  async function load() {
    const supabase = window.awnaSupabase;
    if (!supabase) return;
    const { data, error } = await supabase.functions.invoke("review-order", { body: { action: "list" } });
    if (error || !data || !data.count) return;

    const list = data.reviews || [];
    if (!list.length) return;
    let index = 0;

    const title = el("h2", "margin:0 0 18px;font-size:22px;font-weight:600;color:#4a2640", "\u0622\u0631\u0627\u0621 \u0627\u0644\u0639\u0645\u0644\u0627\u0621");
    const card = el("div", "background:#fdf3f2;padding:22px 20px 16px;text-align:start;border-radius:4px");
    const text = el("p", "margin:0 0 22px;min-height:56px;font-size:16px;line-height:1.7;color:#4a2640");
    const footer = el("div", "display:flex;align-items:center;justify-content:space-between;border-top:1px solid #e6cfd3;padding-top:14px");
    const name = el("div", "font-weight:700;color:#4a2640");
    const rating = el("div", "color:#e88fb4;font-size:18px;letter-spacing:2px");
    footer.append(name, rating);
    card.append(text, footer);

    const arrow = (label, step) => {
      const b = el("button", "width:42px;height:42px;border:1px solid #4a2640;background:none;color:#4a2640;font-size:18px;cursor:pointer", label);
      b.type = "button";
      b.addEventListener("click", () => { index = (index + step + list.length) % list.length; show(); });
      return b;
    };
    const nav = el("div", "display:flex;gap:12px;justify-content:center;margin-bottom:18px");
    nav.append(arrow("\u2192", -1), arrow("\u2190", 1));

    function show() {
      const r = list[index];
      text.textContent = r.comment;
      name.textContent = r.name;
      rating.textContent = stars(r.rating);
    }
    show();

    let timer;
    const restart = () => {
      clearInterval(timer);
      if (list.length > 1) timer = setInterval(() => { index = (index + 1) % list.length; show(); }, 5000);
    };
    nav.addEventListener("click", restart);
    restart();

    section.style.padding = "30px 0 20px";
    section.replaceChildren(title, ...(list.length > 1 ? [nav] : []), card);
    section.hidden = false;
  }

  window.addEventListener("load", load);
})();
