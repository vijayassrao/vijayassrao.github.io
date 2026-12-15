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

Use [photo preview](https://vijayassrao.github.io/#photo) to try a portrait in the current tab. To make a portrait public, commit a JPG named `assets/profile.jpg`. The name uses Fraunces and section titles use Outfit. Both licenses are in `assets/`.
