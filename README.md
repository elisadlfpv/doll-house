# Doll house

An interactive three.js model of a real wooden dollhouse. Orbit it, walk inside, open the front, move the furniture, change the colours, and decorate it with wallpaper and painted motifs.

## Run it on a Mac

Double-click `start.command`, or run `ruby serve.rb` and open http://localhost:5173.

## Layout

- `public/` is the whole website: plain HTML, CSS and JavaScript modules, with three.js included. There is no build step.
- `public/js/motifs.js` draws every motif and wallpaper in code. `stamps.js` paints motifs onto walls and furniture. `ui/maker.js` is the pattern maker.
- `wrangler.jsonc` tells Cloudflare to serve `public/`.
- Everything outside `public/` stays off the website.

## Deploy to Cloudflare

In the Cloudflare dashboard, create a Worker from this GitHub repository. Name it `doll-house`, leave the build command empty and use `npx wrangler deploy` as the deploy command. Each push to `main` then deploys the site.

## Keeping private things out

`.gitignore` skips secrets and the original photos, and a pre-commit check stops commits that look like they contain either. Turn the check on once per clone:

```
git config core.hooksPath .githooks
```

The site needs no secrets. If that changes, store them in Cloudflare, not in this repository.
