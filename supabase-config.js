(() => {
  window.AWNA_CONFIG = Object.assign({
    supabaseUrl: "https://lzswssnznuamfajvxreu.supabase.co",
    supabaseAnonKey: "sb_publishable_8UbDsrzZdcwYJq8IwtoppA_14OLCnCp"
  }, window.AWNA_CONFIG || {});
  const config = window.AWNA_CONFIG;
  const url = String(config.supabaseUrl || "").trim();
  const anonKey = String(config.supabaseAnonKey || "").trim();
  if (!window.supabase?.createClient || !url.startsWith("https://") || !anonKey || anonKey.includes("PASTE_")) {
    window.awnaSupabase = null;
    return;
  }
  window.awnaSupabase = window.supabase.createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
})();
