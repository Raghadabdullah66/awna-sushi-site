(function () {
  const key = "awna-menu-v1";
  const categories = ["sushi", "ramen", "salad", "sides", "drink"];

  function validImage(value) {
    return value === "" || (
      /^[\p{L}\p{N}_./ -]+$/u.test(value) &&
      !value.startsWith("/") &&
      !value.split("/").some(part => part === ".." || part === ".")
    );
  }

  function validItems(items) {
    return Array.isArray(items) && items.length <= 500 && items.every(item =>
      item && typeof item === "object" &&
      ["name", "category", "price", "description", "image", "notes"].every(field => typeof item[field] === "string" && item[field].length <= 2000) &&
      item.name.trim() !== "" && categories.includes(item.category) &&
      validImage(item.image) && typeof item.available === "boolean"
    );
  }

  function parse(text) {
    const data = JSON.parse(text);
    if (!data || data.version !== 1 || !validItems(data.items)) throw new Error("Invalid menu");
    return data.items;
  }

  function read() {
    const text = localStorage.getItem(key);
    return text === null ? null : parse(text);
  }

  function save(items) {
    if (!validItems(items)) throw new Error("Invalid menu");
    localStorage.setItem(key, JSON.stringify({ version: 1, items }));
  }

  function original(document) {
    return Array.from(document.querySelectorAll(".menu-grid .dish-card"), card => {
      const text = selector => card.querySelector(selector)?.textContent.trim() || "";
      const price = text(".dish-price");
      const meta = Array.from(card.querySelectorAll(".dish-meta span"), span => span.textContent.trim()).join("\n");
      return {
        name: text(".dish-title"),
        category: card.dataset.category,
        price: price || meta,
        description: text(".dish-description"),
        image: card.querySelector("img")?.getAttribute("src") || "",
        notes: price ? meta : "",
        available: true
      };
    });
  }

  window.AwnaMenu = { key, categories, validImage, validItems, parse, read, save, original };
}());
