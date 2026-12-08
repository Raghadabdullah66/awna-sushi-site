(() => {
  const config = window.WEB_LINE_CONFIG;
  const colors = config?.colors || {};
  Object.entries(colors).forEach(([name, value]) => {
    document.documentElement.style.setProperty(`--wl-${name}`, value);
  });

  const firebaseConfig = config?.firebase || {};
  const requiredKeys = ["apiKey", "authDomain", "projectId", "appId"];
  const ready = Boolean(window.firebase) && requiredKeys.every((key) => String(firebaseConfig[key] || "").trim());
  const webLine = {
    config,
    db: null,
    auth: null,
    ready,
    setLanguage(language) {
      const selected = language === "en" ? "en" : "ar";
      document.documentElement.lang = selected;
      document.documentElement.dir = selected === "ar" ? "rtl" : "ltr";
      document.querySelectorAll("[data-ar][data-en]").forEach((element) => {
        element.textContent = selected === "en" ? element.dataset.en : element.dataset.ar;
      });
      document.querySelectorAll("[data-ar-placeholder][data-en-placeholder]").forEach((element) => {
        element.placeholder = selected === "en" ? element.dataset.enPlaceholder : element.dataset.arPlaceholder;
      });
      try { localStorage.setItem("web-line-language", selected); } catch (_) {}
      return selected;
    }
  };

  if (ready) {
    try {
      const app = window.firebase.apps.length ? window.firebase.app() : window.firebase.initializeApp(firebaseConfig);
      webLine.app = app;
      webLine.db = window.firebase.firestore(app);
      webLine.auth = window.firebase.auth(app);
    } catch (error) {
      webLine.ready = false;
      console.error("Firebase initialization failed", error);
    }
  }

  window.WebLine = webLine;
  let savedLanguage = config?.language || "ar";
  try { savedLanguage = localStorage.getItem("web-line-language") || savedLanguage; } catch (_) {}
  webLine.setLanguage(savedLanguage);
})();