# VaultNest — Brand Guidelines

Official brand identity reference for **VaultNest** (**v2.1.0**), built by **VISIRA**.

---

## 1. Name & Positioning
- **App Name:** `VaultNest`
- **Creator Credit:** `Built by VISIRA`
- **Version:** `v2.1.0`
- **Tagline / Subtitle:**
  - Setup screen: *Create your master password*
  - Unlock screen: *Welcome to VaultNest — Enter your master password to access your vault*
  - About: *Offline Encrypted Vault*
- **Personality:** Clean, calm, trustworthy, lightweight, zero clutter.

---

## 2. Logo & App Icon
- **Primary mark:** [`icons/icon.svg`](icons/icon.svg) (used in the hero badge, top header, About card, favicon, and privacy curtain).
- **Shape:** Classic symmetrical security shield — taller than wide, peaked top edge, gently curved upper sides, sharp bottom point.
- **Flat geometric facets (no text, shadows, or gradients):**
  - **Top-left & upper-left:** Vault Yellow (`#FCFA70`)
  - **Top-right, upper-right & lower-left:** Vault Aqua (`#85CED1`)
  - **Lower-right:** Vault Navy (`#394671`)
- **Center symbol:** Crisp white (`#FFFFFF`) downward-pointing key with a hollow hexagonal bow overlapping the center facets and **two rectangular teeth on the right side** of the shaft.
- **Icon background:** Off-White Canvas (`#F5F7FA`).
- **PWA maskable icons:**
  - [`icons/icon-192.png`](icons/icon-192.png) — `192 × 192` PNG (78% safe-zone centered)
  - [`icons/icon-512.png`](icons/icon-512.png) — `512 × 512` PNG (78% safe-zone centered)

---

## 3. Color Palette

### Core Brand Colors
| Name | Hex | Role |
|---|---|---|
| **Vault Navy** | `#394671` | Hero banners, primary buttons, virtual card, headings, active pills |
| **Vault Aqua** | `#85CED1` | Focus rings, secondary accents, Bank category tint, dividers |
| **Vault Yellow** | `#FCFA70` | Pin badges, expiry alerts, Card category tint, logo facets, footer heart |

### Neutral Surfaces
| Name | Hex | Role |
|---|---|---|
| **Pure White** | `#FFFFFF` | Cards, bottom sheets, modals, key silhouette |
| **Off-White Canvas** | `#F5F7FA` | App background, logo tile background, `theme_color` |
| **Field Surface** | `#F1F4F8` | Inputs, search bar, grouped info rows, Note category tint |
| **Soft Indigo Tint** | `#EEF0F7` | Login category tint, privacy notice card |

### Category Color Mapping
Used consistently across the **Add** tile picker, **Vault** list icons, and **Detail Sheet** header icon:

| Category | Tile Background | Icon Color |
|---|---|---|
| **Login** | `#EEF0F7` | `#394671` |
| **Bank** | `rgba(133, 206, 209, 0.24)` | `#394671` |
| **Card** | `rgba(252, 250, 112, 0.36)` | `#394671` |
| **Note** | `#F1F4F8` | `#394671` |

---

## 4. Typography (Self-Hosted)
Zero external font requests — bundled locally inside `fonts/`.

| Font | File | Weights | Usage |
|---|---|---|---|
| **Inter** | `fonts/inter-latin.woff2` | `400–800` | Headings, labels, buttons, body text, notes |
| **Alata** | `fonts/alata-latin.woff2` | `400` | Numbers, card numbers, expiry, account numbers, IFSC, Customer ID, item counts, timestamps |

- **Date & Time format:** Always 24-hour local format — `DD/MM/YYYY, HH:MM:SS` (no `AM/PM`).
- **Word export (`.docx`) fallback fonts:** `Calibri` (text), `Consolas` (passwords, account/card numbers, IDs, URLs).

---

## 5. Iconography
All UI icons are inline SVGs centralized in [`icons.js`](icons.js) (`stroke="currentColor"`, rounded caps/joins, clean geometric outlines).

- **Navigation (3 tabs only):** `Vault` (shield), `Add` (circle plus), `Settings` (6-tooth gear)
- **Categories:** `Login` (horizontal key), `Bank` (3-pillar temple), `Card` (striped card), `Note` (folded page)
- **Actions:** `unlock`/`lock`, `eye`/`eyeOff`, `generate`, `copy`/`duplicate`/`check`, `edit`, `trash`, `star`/`starFilled`, `externalLink`, `compactList`, `chevronRight`, `search`, `importFile`, `shieldAlert`, `heart`

---

## 6. UI & Design Principles
- **Mobile-first & airy:** Clean rounded cards (`16–26px` radius), soft hairline borders, subtle shadows, strictly **3 bottom tabs**.
- **Built-in popups only:** All confirmations, pickers, password prompts, and undo toasts are custom in-app components (no native browser `alert()` / `confirm()`).
- **Accessible motion:** Gentle tab/sheet/modal micro-animations honoring `prefers-reduced-motion: reduce`.
- **Credit styling:**
  - Welcome / Lock screen: `v2.1.0 · Built by VISIRA`
  - Settings footer: `Built with ♥ by VISIRA` (solid `#FCFA70` heart, bold `#394671` `VISIRA`)
