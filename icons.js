/* VaultNest — Centralized SVG Icon Registry
 * Edit any icon here to update it everywhere in the app.
 */
(function (global) {
  'use strict';

  const ICONS = {
    // Brand mark: symmetrical faceted shield with downward white key (no shadows, no gradients)
    brandShieldLarge: `<svg viewBox="0 0 512 512" width="46" height="46" fill="none" aria-hidden="true"><defs><clipPath id="vsClipLg"><path d="M256 54 L420 118 C420 170 420 218 416 254 C405 344 342 414 256 458 C170 414 107 344 96 254 C92 218 92 170 92 118 Z"/></clipPath></defs><g clip-path="url(#vsClipLg)"><polygon points="256,50 86,118 256,168" fill="#FCFA70"/><polygon points="86,118 256,168 256,294 86,246" fill="#FCFA70"/><polygon points="256,50 426,118 256,168" fill="#85CED1"/><polygon points="426,118 256,168 256,294 426,246" fill="#85CED1"/><polygon points="86,246 256,294 256,464 86,464" fill="#85CED1"/><polygon points="426,246 256,294 256,464 426,464" fill="#394671"/></g><g fill="#FFFFFF"><path fill-rule="evenodd" d="M256 148 L306 177 L306 235 L256 264 L206 235 L206 177 Z M256 179 L232 193 L232 219 L256 233 L280 219 L280 193 Z"/><rect x="242" y="256" width="28" height="126"/><rect x="270" y="312" width="44" height="22"/><rect x="270" y="346" width="34" height="22"/></g></svg>`,
    brandShieldHeader: `<svg viewBox="0 0 512 512" width="30" height="30" fill="none" aria-hidden="true"><defs><clipPath id="vsClipHd"><path d="M256 54 L420 118 C420 170 420 218 416 254 C405 344 342 414 256 458 C170 414 107 344 96 254 C92 218 92 170 92 118 Z"/></clipPath></defs><g clip-path="url(#vsClipHd)"><polygon points="256,50 86,118 256,168" fill="#FCFA70"/><polygon points="86,118 256,168 256,294 86,246" fill="#FCFA70"/><polygon points="256,50 426,118 256,168" fill="#85CED1"/><polygon points="426,118 256,168 256,294 426,246" fill="#85CED1"/><polygon points="86,246 256,294 256,464 86,464" fill="#85CED1"/><polygon points="426,246 256,294 256,464 426,464" fill="#394671"/></g><g fill="#FFFFFF"><path fill-rule="evenodd" d="M256 148 L306 177 L306 235 L256 264 L206 235 L206 177 Z M256 179 L232 193 L232 219 L256 233 L280 219 L280 193 Z"/><rect x="242" y="256" width="28" height="126"/><rect x="270" y="312" width="44" height="22"/><rect x="270" y="346" width="34" height="22"/></g></svg>`,

    // Status / UI icons
    shieldAlert: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8L20 6v6c0 4.8-3.4 8-8 9.2C7.4 20 4 16.8 4 12V6l8-3.2z"/><path d="M12 7.8v5"/><circle cx="12" cy="16" r="1" fill="currentColor" stroke="none"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.4" fill="currentColor" stroke="none"/></svg>`,
    unlock: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M16 10.5V7.5a4 4 0 0 0-7.75-1.4"/><circle cx="12" cy="15.5" r="1.4" fill="currentColor" stroke="none"/></svg>`,
    lockSm: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.4" fill="currentColor" stroke="none"/></svg>`,
    importFile: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8.5L19 7.5V21H6V3z"/><path d="M14 3v5h5" fill="currentColor"/><path d="M12.5 18v-6.5"/><path d="M9.5 14.2L12.5 11.2l3 3"/></svg>`,
    search: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6 0-10-7-10-7a21.8 21.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 5c6 0 10 7 10 7a21.8 21.8 0 0 1-3.17 4.49"/><path d="M14.12 14.12a3 3 0 0 1-4.24-4.24"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`,
    generate: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="3.5" width="11" height="14" rx="2"/><path d="M5 7v11.5a2 2 0 0 0 2 2h8.5"/></svg>`,
    duplicate: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="3.5" width="11" height="14" rx="2"/><path d="M5 7v11.5a2 2 0 0 0 2 2h8.5"/><path d="M14 8v5M11.5 10.5h5"/></svg>`,
    check: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="butt" stroke-linejoin="miter" aria-hidden="true"><path d="M4.5 12.5L9.5 17.5L19.5 6.5"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 20H20"/><path d="M15.8 4.2a2.2 2.2 0 0 1 3.1 3.1L8.5 17.7 4 19l1.3-4.5L15.8 4.2z"/><path d="M14 6l3.1 3.1"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5h16"/><path d="M9.5 6.5V4h5v2.5"/><path d="M6 6.5v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-12"/><path d="M10 10.5v6M14 10.5v6"/></svg>`,
    star: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 14.9 8.9 21.4 9.8 16.7 14.4 17.8 20.9 12 17.8 6.2 20.9 7.3 14.4 2.6 9.8 9.1 8.9 12 3"/></svg>`,
    starFilled: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 14.9 8.9 21.4 9.8 16.7 14.4 17.8 20.9 12 17.8 6.2 20.9 7.3 14.4 2.6 9.8 9.1 8.9 12 3"/></svg>`,
    chevronRight: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>`,
    externalLink: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/></svg>`,
    compactList: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>`,
    heart: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" stroke="none" aria-hidden="true"><path d="M12 20.6l-1.45-1.32C5.4 14.6 2 11.5 2 7.7 2 4.6 4.42 2.2 7.5 2.2c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.4 5.5 5.5 0 3.8-3.4 6.9-8.55 11.58L12 20.6z"/></svg>`,

    // Category icons
    login: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.8 10a4 4 0 1 0 0 4H14l1.5 2 1.5-2h1.5l1.5 2 2-2-2-4H10.8z"/><circle cx="7" cy="12" r="1.2" fill="currentColor" stroke="none"/></svg>`,
    bank: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="3 9 12 3.5 21 9 3 9"/><path d="M6.5 12v5M12 12v5M17.5 12v5M3 20h18"/></svg>`,
    card: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19" stroke-width="3.2"/></svg>`,
    note: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8.5L19 7.5V21H6V3z"/><path d="M14 3v5h5" fill="currentColor"/><path d="M9.5 13h6M9.5 16.8h6"/></svg>`,

    // Bottom navigation icons (3 tabs)
    navVault: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8L20 6v6c0 4.8-3.4 8-8 9.2C7.4 20 4 16.8 4 12V6l8-3.2z"/></svg>`,
    navAdd: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>`,
    navSettings: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" aria-hidden="true"><path d="M10 3h4l.6 2.5a6.8 6.8 0 0 1 1.7 1l2.4-.9 2 3.5-1.9 1.6a6.8 6.8 0 0 1 0 2l1.9 1.6-2 3.5-2.4-.9a6.8 6.8 0 0 1-1.7 1L14 21h-4l-.6-2.5a6.8 6.8 0 0 1-1.7-1l-2.4.9-2-3.5 1.9-1.6a6.8 6.8 0 0 1 0-2L3.3 9.7l2-3.5 2.4.9a6.8 6.8 0 0 1 1.7-1L10 3z"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/></svg>`
  };

  function hydrateIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => {
      const name = el.dataset.icon;
      if (ICONS[name]) {
        el.innerHTML = ICONS[name];
      }
    });
  }

  global.VaultIcons = {
    ...ICONS,
    hydrate: hydrateIcons
  };

  document.addEventListener('DOMContentLoaded', () => hydrateIcons(document));
})(window);
