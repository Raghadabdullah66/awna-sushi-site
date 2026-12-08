(() => {
  const section = document.getElementById("reviews");
  if (!section) return;

  const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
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

    const circle = el("div", "display:flex;flex-direction:column;align-items:center;justify-content:center;width:96px;height:96px;margin:0 auto;border-radius:50%;background:#e88fb4;color:#4a2640;box-shadow:0 4px 14px #e88fb455");
    circle.append(
      el("div", "font-size:24px;font-weight:700;line-height:1;direction:ltr", data.average.toFixed(1)),
      el("div", "margin-top:4px;color:#fff;font-size:11px;letter-spacing:1px", stars(Math.round(data.average))),
      el("div", "margin-top:3px;font-size:9px;opacity:.85", `${data.count} تقييم`),
    );
    section.style.padding = "20px 0";
    section.replaceChildren(circle);
    section.hidden = false;
  }

  window.addEventListener("load", load);
})();
