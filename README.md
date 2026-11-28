# Safe Bridge Pathway: demo prototype

A static, clickable demo of the Safe Bridge journey for young adults (18–30) in Zimbabwe:
Discover → Check-in & consent → Guided support → Human referral → Follow-through.

**Demo only.** All chat replies are scripted, all providers are fictional samples, and no data is stored or sent anywhere. There is no backend, no real AI and no clinical advice.

## Files
- `index.html`: structure and dialogs
- `style.css`: styles (dark navy/teal, light mode supported)
- `script.js`: router, check-in, scripted chat, referrals, tracker, USSD simulation
- `logo.jpg`: Safe Bridge logo

## Run locally
Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Deploy to GitHub Pages
1. Create a new GitHub repository and upload these four files and `README.md` to the root of the `main` branch.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, then **Save**.
4. After a minute, your site appears at `https://<your-username>.github.io/<repo-name>/`.

## Safety notes before any real use
- Add verified local emergency numbers and an on-call human responder process (the emergency dialog currently contains a placeholder).
- The crisis keyword check in `script.js` is a demo safeguard, not a clinical tool. Real escalation rules need clinician review.
- Replace sample providers with confirmed partners and complete ethics and data-protection review.
