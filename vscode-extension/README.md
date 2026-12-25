# Visual Fix (editor side)

Works with VS Code, Cursor, Windsurf and Antigravity.

Pair it with the **Visual Fix** Chrome extension. Click any element on your localhost site, change it visually, then press **Find in code**. This extension finds the file and line, highlights it, and can apply the change for you. Ctrl+Z undoes it.

- Status bar → **Visual Fix**: click to copy the pairing code.
- Command palette → `Visual Fix: Copy Pairing Code`, `Show Change Log`, `Restart Connection`.
- Listens on `127.0.0.1:5179` (or the next free port) and only accepts requests carrying your pairing code from a browser extension.
