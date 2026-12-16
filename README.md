# Chirag Ameta portfolio

A static, no-build portfolio site made from Chirag's CV. Plain HTML, CSS and JavaScript.

## Files

- `index.html`, `styles.css`, `script.js`: the site
- `assets/Chirag-Ameta-Resume.pdf`: the CV behind the Download CV buttons
- `assets/favicon.svg`, `assets/og.png`: tab icon and link preview image
- `vercel.json`: clean URLs and basic headers

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose Add New, then Project, and import the repository.
3. Framework Preset: Other. Leave Build Command and Output Directory empty. Root Directory: the folder that holds `index.html`.
4. Deploy. Vercel gives a public link, and every push to the main branch redeploys.

## Edit

- Text and numbers: `index.html`
- Colors and fonts: variables at the top of `styles.css`
- To remove your phone number from the downloadable CV, replace `assets/Chirag-Ameta-Resume.pdf` with a version without it. The page itself shows only email and LinkedIn.

## Test locally

    python3 -m http.server 8000

Then open http://localhost:8000.
