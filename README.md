# Priority Desk — שולחן עדיפויות

A Hebrew/English task manager with a macOS-inspired dark UI.  
Live at: `https://<your-username>.github.io/priority-desk/`

## Features

- 🔴 Priority tiers: Critical / High / Medium / Low
- 📝 Inline editing of title and notes
- ⏰ Email reminders with date/time picker
- 📧 Send task updates via Outlook (mailto)
- 🔍 Free-text search and filtering
- 🌐 Hebrew / English toggle with full RTL support
- 💾 All data stored in localStorage (no server needed)
- 📤 Export / Import JSON backup
- ⠿ Drag-and-drop task reordering

## Getting Started

No build step required — pure HTML/CSS/JS.

### Run locally
Just open `index.html` in any browser.

### Deploy to GitHub Pages
1. Push this repo to GitHub
2. Go to **Settings → Pages**
3. Source: **Deploy from a branch → main → / (root)**
4. Save — your site will be live in ~1 minute

## File Structure

```
priority-desk/
├── index.html   # App shell + HTML markup
├── style.css    # All styles (CSS variables, layout, components)
├── app.js       # All logic (state, render, localStorage, i18n)
├── .gitignore
└── README.md
```

## License

MIT
