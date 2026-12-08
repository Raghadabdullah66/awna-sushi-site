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

    const review = data.reviews[0];
    if (!review) return;
    const circle = el("div", "display:flex;flex-direction:column;align-items:center;justify-content:center;width:96px;height:96px;margin:0 auto;border-radius:50%;background:#e88fb4;color:#4a2640;box-shadow:0 4px 14px #e88fb455");
    circle.append(
      el("div", "font-size:15px;font-weight:700;line-height:1.2;max-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap", review.name),
      el("div", "margin-top:5px;color:#fff;font-size:12px;letter-spacing:1px", stars(review.rating)),
    );
    section.style.padding = "20px 0";
    section.replaceChildren(circle);
    section.hidden = false;
  }

  window.addEventListener("load", load);
})();
