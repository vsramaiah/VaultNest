# VaultNest User Manual (`v2.1.0`)

**VaultNest** is a lightweight, offline-first **Progressive Web App (PWA)** for storing your app logins, bank details, card information, and secure notes — encrypted directly on your device with **no servers, no accounts, and no cloud uploads**.

> Built by **VISIRA** · See [BRAND.md](BRAND.md) for logo, colors, typography, and design guidelines.

---

## Table of Contents
1. [Getting Started](#1-getting-started)
2. [First-Time Setup & Unlocking](#2-first-time-setup--unlocking)
3. [Managing Your Vault](#3-managing-your-vault)
4. [Smart Features & Shortcuts](#4-smart-features--shortcuts)
5. [Backups & OneDrive / Google Drive Sync](#5-backups--onedrive--google-drive-sync)
6. [Exporting to Word (`.docx`)](#6-exporting-to-word-docx)
7. [Security & Settings](#7-security--settings)
8. [FAQ & Troubleshooting](#8-faq--troubleshooting)
9. [Project Files](#9-project-files)

---

## 1. Getting Started

### Run Locally (Windows / macOS / Linux)
From the `AG_VaultNest` folder:

```powershell
python -m http.server 8080
```

Open **`http://localhost:8080`** in **Chrome** or **Edge**.

### Install as an App (PWA)
- **Desktop (Chrome / Edge):** Click the **Install VaultNest** icon in the browser address bar.
- **Mobile (Android / iOS):** Host the folder over **HTTPS** (e.g., Cloudflare Pages + Access, Vercel, or Netlify), open the link in Chrome/Safari, and tap **Add to Home Screen**.

Once installed, VaultNest works **100% offline** (including fonts, icons, and encrypted `.docx` export).

---

## 2. First-Time Setup & Unlocking

### Creating a New Vault
1. Open VaultNest — you'll see the **Welcome to VaultNest** setup screen.
2. Enter a **Master Password** (minimum **8 characters**; watch the 4-segment strength meter).
3. Re-enter it in **Confirm master password**.
4. Tap **Create Vault**.

> **Important:** There is **no server and no password recovery**. If you forget your Master Password, your encrypted data cannot be recovered.

### Unlocking an Existing Vault
1. Enter your Master Password (use the **eye icon** to show/hide if needed).
2. Tap **Unlock Vault**.

### Restoring on a New Device
On the first-time **Create Vault** screen, tap **Import Backup (`.vault`)**, select your backup file, and enter its Master Password to restore everything.

---

## 3. Managing Your Vault

VaultNest uses **3 bottom tabs**: **`Vault`**, **`Add`**, and **`Settings`**.

### Browsing Items (`Vault` tab)
- Items are sorted **A–Z**, with **Pinned** items always at the top.
- Filter using the category pills: **`All`**, **`Logins`**, **`Bank`**, **`Cards`**, **`Notes`**.
- Each icon tile uses its matching category color:
  - **Login** — soft indigo
  - **Bank** — soft aqua
  - **Card** — soft yellow
  - **Note** — soft gray
- Toggle **`Compact` / `Normal`** next to the item count for tighter rows when you have 30+ saved items.

### Adding a New Item (`Add` tab)
1. Tap one of the 4 category tiles (**`Login`**, **`Bank`**, **`Card`**, **`Note`**).
2. Fill in the details:
   - **Login:** App/Website Name, Username/Email, Password *(with Show/Hide & Generate)*, URL, Notes
   - **Bank:** Bank Name, Account Holder Name, Customer ID, Account Number, IFSC/Routing/SWIFT, Branch, Net Banking ID, Net Banking Password, Notes
   - **Card:** Card Label/Bank, Cardholder Name, Card Number, Expiry (`MM/YY`), Notes
   - **Note:** Title, Secure Note Content *(hidden from the list preview)*
3. *(Optional)* Tap **`+ Add Field`** above Notes to add **Custom Fields** (mark each as **`Visible`** or **`Hidden`**).
4. Tap **Save to Vault**.

### Viewing, Pinning, Duplicating, Editing & Deleting
Tap any item in **Vault** to open its **Detail Sheet**:
- **Show / Hide** sensitive values using the eye icon.
- **Copy** any field with one tap *(secret values auto-clear from the clipboard after **30 seconds**)*.
- **Open Website** *(Login URLs)* using the external-link icon.
- **Pin** *(star icon)* to keep important items at the top of your vault.
- **Duplicate** *(copy-plus icon)* to open a pre-filled **Entry Form** (`(Copy)` added to the title) so you can tweak details without overwriting the original.
- **Edit** to update fields or custom fields.
- **Delete** (with in-app confirmation). After deleting, a **5-second `Undo` toast** appears so you can restore the item instantly.

### Card Preview
Opening a **Card** displays a virtual card preview with:
- Auto-detected network label (**`VISA`**, **`MASTERCARD`**, **`RUPAY`**, **`AMEX`**, **`DISCOVER`**)
- Masked card number (`•••• •••• •••• 5678`) with **`Show number` / `Hide number`** and **`Copy number`**
- **`Expiring soon`** (within 60 days) or **`Expired`** badges in both the list and card preview

---

## 4. Smart Features & Shortcuts
- **Instant Search:** Search by title, username, URL, bank holder, Customer ID, IFSC, branch, custom field name, or **last 4 digits** of a card or account number.
- **Clear Filters:** When a search/filter has no matches, tap **`Clear filters`** to reset instantly.
- **Autocomplete Suggestions:** Non-secret fields (App name, Email, Holder, IFSC, Branch, Custom Field labels) suggest values from your previous entries. Passwords, account numbers, and card numbers are never suggested.
- **Smart Card Formatting:** Card numbers auto-space as `4444 4444 4444 4444`; Expiry automatically inserts `/` after `MM` (`0829` → `08/29`).
- **Password Strength & Reuse Warning:** Live 4-segment strength bar on Login & Bank password fields, plus a gentle warning if you reuse the same password on another saved item.
- **24-Hour Timestamps:** `Last Saved` and `Last Backup` always display in `DD/MM/YYYY, HH:MM:SS` local format.

---

## 5. Backups & OneDrive / Google Drive Sync

All live data stays in your browser's local **`IndexedDB`**. If you clear browser site data, that local copy is deleted — so keep backups!

### Manual Encrypted Backup (`.vault`)
1. Go to **Settings → Backup & Sync**.
2. Tap **`Export .vault`** to download `vaultnest-backup-YYYYMMDDTHHMMSS.vault`.
3. Store the file somewhere safe (OneDrive, Google Drive, USB drive).
4. To restore later, tap **`Import .vault`**, enter the backup's Master Password, verify the item count, and confirm. *(Wrong passwords or canceled imports never touch your current vault.)*
5. A subtle **yellow dot** appears on the **Settings** tab if you have saved items and your last backup is **`Never`** or older than **7 days**.

### Automatic OneDrive / Google Drive Sync *(Desktop Chrome / Edge)*
1. Go to **Settings → Backup & Sync**.
2. Next to **Linked File**, click **`Link`**.
3. Choose your **OneDrive** or **Google Drive** folder (e.g., `OneDrive\VaultNest\vaultnest.vault`).
4. Every time you save, edit, delete, pin, or change your master password, VaultNest updates that encrypted file automatically while your cloud app syncs it in the background.
5. Click **`Change`** to re-link or re-grant permission after a browser restart, or **`Unlink`** to stop mirroring.

> **On Mobile:** Download `vaultnest.vault` from your OneDrive / Google Drive app, then import it via **`Import .vault`**.

---

## 6. Exporting to Word (`.docx`)

Need a printable, formatted copy that opens directly in Microsoft Word?

1. Go to **Settings → Backup & Sync**.
2. Tap **`Export to Word (.docx)`**.
3. Re-enter your **current Master Password** to verify your identity.
4. Set a **separate file password** (**8+ characters**, different from your Master Password).
5. VaultNest creates a real formatted **`.docx`** (grouped by category with `Consolas` monospace for sensitive values, A4 layout, and page numbers) encrypted offline with **ECMA-376 Agile AES-256** (`vaultnest-export-YYYYMMDDTHHMMSS.docx`).

If encryption fails or the vault locks during export, **nothing is downloaded**.

---

## 7. Security & Settings

Go to **Settings → Security**:
- **Auto-lock:** Choose **`On Exit`** (locks immediately when you leave/minimize), **`1 minute`**, **`5 minutes`**, **`15 minutes`**, or **`Never (manual lock)`**. Returning to the app locks immediately if the timeout passed, or waits only the remaining time.
- **Blur screen on app switch:** Toggle **`On`** to cover the unlocked vault with a blurred **VaultNest** shield whenever the browser loses focus (protects against app-switcher screenshots).
- **Change master password:** Tap to expand, verify your **current** password, and set a new **8+ character** password. Your vault is re-encrypted with **600,000 PBKDF2-SHA256 iterations** (keeping your old password if saving fails).
- **Lock Button (Header):** Tap the padlock icon in the top-right corner anytime to lock immediately. If a save is still running, VaultNest hides the screen right away, finishes writing safely, and then clears all data from memory.

**About & Reset (`Settings → About`):**
- Shows app version (**`v2.1.0`**), encryption standard (**`AES-256-GCM`**), and **`Last Saved`** timestamp.
- **`Erase Local Vault`** permanently clears the encrypted vault from this browser (always export a `.vault` backup first).

---

## 8. FAQ & Troubleshooting

**What if I forget my Master Password?**
It cannot be recovered. VaultNest has no backend, no email reset, and no backdoor — that is what keeps your data private.

**Why doesn't VaultNest store ATM PIN, UPI PIN, or CVV?**
For extra safety, VaultNest intentionally excludes `CVV`, `ATM PIN`, and `UPI PIN` from its built-in forms and automatically removes any legacy values on the next unlock.

**What happens if I clear my browser data?**
Browser `IndexedDB` is wiped. Use **Direct `.vault` File Link** (desktop Chrome/Edge) or keep regular **`.vault` backups** so you can restore anytime.

**I updated the app files, why do I still see the old version?**
Close and reopen the tab, or press **`Ctrl + Shift + R`** (hard refresh). If a very old service worker is stuck, open **`F12` → Application → Service Workers → Unregister** and refresh.

**Do I need internet to use VaultNest?**
No. Fonts, icons, crypto, and `.docx` export are all bundled locally inside the app folder with a strict Content-Security-Policy blocking external origins.

---

## 9. Project Files

```text
AG_VaultNest/
├── index.html          # App shell, strict CSP, modals & 3-tab layout
├── styles.css          # Design system, animations & self-hosted @font-face
├── app.js              # Vault state, security flows, search, forms & settings
├── crypto.js           # PBKDF2-SHA256 (600k) + AES-256-GCM encryption
├── storage.js          # IndexedDB, .vault import/export & File System Access link
├── icons.js            # Centralized SVG icon registry & faceted shield logo
├── manifest.json       # PWA manifest (installable offline app)
├── sw.js               # Hybrid offline service worker (vaultnest-v88: cache-first assets, network-first HTML)
├── fonts/              # Self-hosted Inter & Alata woff2 fonts
├── icons/              # SVG logo + 192x192 / 512x512 maskable PNG icons
├── vendor/             # Offline docx-export.min.js (ECMA-376 Agile AES-256)
├── .gitignore          # Blocks *.vault, *.docx, *.doc, *.zip, and .env from git
├── BRAND.md            # Brand guidelines (logo, colors, fonts & iconography)
└── README.md           # This user manual
```

---

**VaultNest v2.1.0 · Built by VISIRA**
