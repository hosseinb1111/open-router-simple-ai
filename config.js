// Local development only.
//
// Copy this file to config.js and fill in your Supabase values:
//   cp config.example.js config.js
//
// config.js is in .gitignore. On GitHub Pages, deploy-pages.yml writes the
// real file from the SUPABASE_URL and SUPABASE_ANON_KEY repository secrets.
window.APP_CONFIG = Object.freeze({
  SUPABASE_URL: "https://your-project-ref.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_your_key_here"
});
