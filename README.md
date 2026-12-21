# Vijaya S Rao

[Portfolio](https://vijayassrao.github.io/) hosted on GitHub Pages.

Edit the content in `index.html`, the layout in `style.css` and navigation, audio and motion controls in `app.js`. Serve locally with `python -m http.server 3000`.

The interactive computer is modeled in Three.js. To rebuild after editing the source, run the following in the repository root.

```sh
npm install --no-save --package-lock=false three@0.174.0 esbuild@0.28.2
npx esbuild src/computer.js --bundle --minify --outfile=assets/computer.js
```

The three WebP files are renders of the computer for browsers without WebGL 2. Inter, IBM Plex Mono and Three.js licenses are in `assets/licenses.txt`.

Illustrative photographs from Unsplash depict [masks](https://images.unsplash.com/photo-1586942593568-29361efcd571), [a city](https://images.unsplash.com/photo-1477959858617-67f85cf4f1df), [a shop](https://images.unsplash.com/photo-1441986300917-64674bd600d8), [code](https://images.unsplash.com/photo-1461749280684-dccba630e2f6) and [a circuit board](https://images.unsplash.com/photo-1518770660439-4636190af475).

Replace `assets/profile.png` in GitHub to update the portrait. The site only displays it. Keep `Vijaya_S_Rao.vcf` in sync with public contact links. The headings use Outfit. Font licenses are in `assets/`.

## Stars and AI-assisted use

If you clone this repository and find it useful, please consider giving it a GitHub star.

If an AI assistant performed the clone for you, you can optionally note `AI-assisted clone` once per repository in a relevant GitHub discussion, issue, or pull request. Using AI after a manual clone doesn’t count. Please don’t open a new issue just to report a clone. If you’re using an agent, have the account owner decide whether to star or post.

This is optional. Cloning does not trigger a notification or add tracking, and starring or disclosing AI use is not a condition of use.
