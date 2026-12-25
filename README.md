# Visual Fix (version 3: Design mode)

Design and edit your localhost website like Canva, then send the changes straight into your code, or copy a ready-made prompt for your AI tool.

```
Chrome extension  ⇄  127.0.0.1:5179 (pairing code)  ⇄  Editor extension  ⇄  your project files
```

## Folders

| Folder | What it is |
|---|---|
| `chrome-extension/` | The on-page editor: toolbar, Add panel, theme, phone preview, Send to code |
| `vscode-extension/` | Editor side for VS Code, Cursor, Windsurf and Antigravity: finds the line and applies changes |
| `vscode-extension/visual-fix-0.3.2.vsix` | Ready-to-install editor extension |
| `sample-site/`, `plain-html-sample/` | Test websites |
| `tools/dev-harness.js` | Test helper only |

## Install or update

1. **Editor extension:**
   ```powershell
   code --install-extension "C:\Users\Rishav\Downloads\extention\vscode-extension\visual-fix-0.3.2.vsix" --force
   ```
   Then press **Ctrl+Shift+P → Reload Window**. In Cursor, use `cursor --install-extension …`; in Antigravity or Windsurf, use Extensions → `…` → **Install from VSIX**.
2. **Chrome:** go to `chrome://extensions` and click **↻** on the Visual Fix card. For a first install, turn on Developer mode, click **Load unpacked** and pick the `chrome-extension` folder.
3. **Pair them (first time only):** click **Visual Fix** in the editor's status bar, then paste the code into the Chrome extension's popup.

## How to use it

Open your site on localhost and press **Alt+Shift+E** (or add `#visualfix` to the page address).

### Edit
| You want to… | Do this |
|---|---|
| Select something | Click it. Hover shows what you're about to pick |
| Change words | **Double-click** the text and type. Enter saves, Esc cancels |
| Font, size, colour, bold/italic/underline, align | The floating toolbar above the selection |
| Make it bigger or smaller | Drag a **corner handle** |
| Spacing / rounded corners | Toolbar spacing and corners buttons |
| Change a link (WhatsApp, phone, email…) | 🔗 in the toolbar |
| Replace an image | Double-click the image, or **Replace** in the toolbar |
| Select the box around it | ↖ in the toolbar |
| Undo | Ctrl+Z, or ↶ in the bottom bar |

### Design (new in v3)
| You want to… | Do this |
|---|---|
| Add a heading, text, button, image, card, columns, list, quote, divider or space | **+ Add** (bottom bar or toolbar) → pick **Above / Below / Inside** → click a tile |
| Add a whole section (hero, features, numbers, testimonials, pricing, FAQ, call to action, contact form, gallery, footer) | **+ Add** → *Ready-made sections*. It uses your site's colours and goes after the current section |
| Select many items (like Canva) | **Press and drag** on the page to draw a box around them. Everything fully inside is selected |
| Add or remove one item from the selection | **Shift+click** it (or Shift+drag another box) |
| Move all selected items together | Drag the **✥** handle in the "N selected" toolbar |
| Select every similar item (all cards…) | **⋯ → Select all like this** |
| Group items into one box | Select them (drag a box or Shift+click) → **Group** (Ctrl+G). Then drag ✥ to move the whole group |
| Ungroup | Select the box → **⋯ → Ungroup** (Ctrl+Shift+G) |
| Move anything anywhere | Drag the **✥** handle in the toolbar and drop it where the purple line shows |
| Rows, columns, alignment, gap, width | Select a box → **Layout** button |
| Hide on phones or computers | **Layout → Show on** |
| Change a brand colour or font everywhere | 🎨 **Theme** in the bottom bar |
| Phone or tablet only | Bottom bar → 📱 / tablet icon |
| Find what breaks the phone layout | Bottom bar → ⚠ |
| Put it all in the code | **Send to code → Fix all in code** |
| Use your AI tool instead | **Send to code → Copy prompt for AI** |

## What "Fix in code" handles

- ✅ Tailwind classes, including phone-only (`md:`) changes and your site's own colour classes
- ✅ New elements and sections, written as clean Tailwind (or plain HTML/JSX with styles on non-Tailwind sites). In React, a `<>…</>` wrapper is added when needed
- ✅ Group / ungroup, drag-and-drop moves, delete, duplicate
- ✅ Theme: one colour or font replaced in every project file (CSS, Tailwind config, classes)
- ✅ Text, links, image descriptions, new images (saved into `images/` or `public/images/`), Google Fonts
- ⚠️ Plain CSS values, text from variables/props, list items from `.map()`, moves between different component files, and colours that come from Tailwind's built-in palette only: these show "change by hand" with exact instructions, plus **Copy prompt**

Every applied change can be undone in the editor with **Ctrl+Z**.

## Tests

```powershell
cd "C:\Users\Rishav\Downloads\extention\vscode-extension"; npm test
```
