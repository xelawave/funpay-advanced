(() => {
  'use strict';

  const root = document.documentElement;
  const schemes = globalThis.fpaThemeSchemes;
  let originalTheme;
  let appliedTheme;

  function syncSupportTheme() {
    const theme = root.dataset.fpaTheme;
    const scheme = Object.hasOwn(schemes, theme) ? schemes[theme] : null;
    const siteTheme = root.getAttribute('data-bs-theme');
    if (!scheme) {
      if (appliedTheme !== undefined && siteTheme === appliedTheme) {
        if (originalTheme === null) root.removeAttribute('data-bs-theme');
        else if (originalTheme !== siteTheme) root.setAttribute('data-bs-theme', originalTheme);
      }
      appliedTheme = undefined;
      originalTheme = undefined;
      return;
    }

    if (appliedTheme === undefined || siteTheme !== appliedTheme) originalTheme = siteTheme;
    appliedTheme = scheme;
    if (siteTheme !== scheme) root.setAttribute('data-bs-theme', scheme);
  }

  new MutationObserver(syncSupportTheme).observe(root, {
    attributeFilter: ['data-fpa-theme', 'data-bs-theme']
  });
  syncSupportTheme();
})();
