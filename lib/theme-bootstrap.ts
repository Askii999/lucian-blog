export const openingSessionKey = 'lucian-opening-seen-v2';

// Runs before first paint so a returning reader sees the right theme and page.
export const themeBootstrap = `(function () {
  var root = document.documentElement;
  var theme = root.dataset.theme || 'dark';
  try {
    var saved = localStorage.getItem('still-theme');
    if (saved === 'light' || saved === 'dark') theme = saved;
    if (localStorage.getItem('still-motion') === 'off') root.dataset.openingSeen = '';
  } catch {}
  try {
    var replay = location.pathname === '/' && new URLSearchParams(location.search).get('intro') === '1';
    if (!replay && sessionStorage.getItem('${openingSessionKey}') === '1') root.dataset.openingSeen = '';
  } catch {}
  root.dataset.theme = theme;
  try { document.cookie = 'still-theme=' + theme + '; Path=/; Max-Age=31536000; SameSite=Lax'; } catch {}
})();`;
