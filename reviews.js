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

    section.replaceChildren();
    section.append(
      el("h2", "margin:0 0 8px;font-size:22px;color:#4a2640", "تقييم العملاء"),
      el("div", "display:grid;place-items:center;width:110px;height:110px;margin:10px auto;border-radius:50%;background:#4a2640;color:#fff;font-size:34px;font-weight:700;direction:ltr;box-shadow:0 6px 20px #4a264040", data.average.toFixed(1)),
      el("div", "color:#d96b58;font-size:22px;letter-spacing:3px", stars(Math.round(data.average))),
      el("div", "margin:4px 0 18px;color:#847780;font-size:12px", `من ${data.count} تقييم`),
    );

    const list = el("div", "display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;text-align:right");
    data.reviews.forEach((review) => {
      const card = el("div", "padding:14px;border:1px solid #e9e1e4;border-radius:6px;background:#fffdfb");
      card.append(
        el("div", "color:#d96b58;font-size:16px;letter-spacing:2px", stars(review.rating)),
        el("p", "margin:8px 0;font-size:13px;line-height:1.7;color:#30272d", review.comment),
        el("div", "font-size:11px;color:#847780", review.name),
      );
      list.append(card);
    });
    section.append(list);
    section.hidden = false;
  }

  window.addEventListener("load", load);
})();
