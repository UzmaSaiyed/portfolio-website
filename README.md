# Uzma Saiyed — Portfolio

A static portfolio site: plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## What's in the folder

```
index.html        Home page
project.html      Case-study page (one page for all projects, e.g. project.html?id=code-repair-agent)
css/style.css     All styles
js/data.js        Project and case-study text — edit content here
js/main.js        Page behaviour (loader, scroll-driven projects, navbar)
js/fx.js          Hover effects (pixel cursor trail, link text burst, pixel lens)
js/pixels.js      Pixel transitions between projects and pages
js/project.js     Fills the case-study page from data.js
```

## Run it on your computer

The site must be opened through a local web server (opening `index.html` by double-click also works, but a server is closer to how it runs when deployed).

1. Unzip the folder.
2. Open a terminal in the unzipped folder.
3. Start a server with **one** of these:

   ```bash
   python3 -m http.server 4173
   ```

   or, if you have Node.js:

   ```bash
   npx serve -l 4173
   ```

4. Open http://localhost:4173 in your browser.
5. Press `Ctrl + C` in the terminal to stop the server.

You need an internet connection for the fonts (they load from Google Fonts).

Tip: the loading screen only plays once per browser tab. Open a new tab to see it again.

## Deploy to Vercel

Pick one of the two ways below. No settings are needed: it is a static site.

### Option A — through GitHub (recommended)

1. Create a new repository on https://github.com/new (for example `portfolio`).
2. In a terminal, inside the unzipped folder, run these one at a time (replace `YOUR-USERNAME` and the repository name):

   ```bash
   git init
   git add .
   git commit -m "Portfolio site"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/portfolio.git
   git push -u origin main
   ```

3. Go to https://vercel.com and sign in with GitHub.
4. Click **Add New… → Project** and import the repository.
5. On the configure screen use:
   - **Framework Preset:** Other
   - **Root Directory:** `./`
   - **Build Command:** leave empty
   - **Output Directory:** leave empty
6. Click **Deploy**. After about a minute Vercel gives you a live URL.

From then on, every `git push` to `main` redeploys the site automatically.

### Option B — from the terminal with the Vercel CLI

1. Install Node.js from https://nodejs.org if you don't have it.
2. Install the Vercel CLI:

   ```bash
   npm install -g vercel
   ```

3. Inside the unzipped folder, run:

   ```bash
   vercel
   ```

   Log in when asked, then accept the defaults (set up and deploy: yes, link to existing project: no, directory: `./`, override settings: no). This gives you a preview URL.

4. Publish it to the production URL:

   ```bash
   vercel --prod
   ```

### Replacing the current portfolio (uzmasaiyed-portfolio.vercel.app)

To put this site on the existing address instead of a new one, do either of these:

- **Reuse the existing project:** push these files into the GitHub repository that the current Vercel project is connected to (replacing the old files). Vercel redeploys to the same URL.
- **Move the domain:** deploy this as a new project, then in the old project go to **Settings → Domains**, remove `uzmasaiyed-portfolio.vercel.app`, and add it under **Settings → Domains** of the new project.

### Custom domain (optional)

In the Vercel project go to **Settings → Domains**, add your domain, and follow the DNS instructions shown there.

## Editing content

- **Projects and case studies:** `js/data.js`. Each project has its name, summary, stats, steps and tech stack.
- **Everything else on the home page** (headline, internships, skills, education, certificates, contact): `index.html`.
- **Colours and fonts:** the variables at the top of `css/style.css`.

Note: the terminal-style project pictures are illustrative mock-ups. Their lines are set in the `screen` part of each project in `js/data.js`.
