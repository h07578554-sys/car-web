# VELOCITY X

A responsive automotive concept experience for WebNexa Studio, built with React, Vite, modern CSS and Lucide icons.

## Run locally

Use Node.js 22.12 or newer and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. The project uses a workspace-local pnpm store.

```sh
pnpm build
pnpm preview
```

The production site is in `dist/`. Deploy that directory to Cloudflare Pages or GitHub Pages. For Cloudflare Pages, use `pnpm build` as the build command and `dist` as the output directory. Vite uses a relative base so the site also works under a GitHub Pages repository path.

## GitHub Pages

This repository publishes the `docs/` directory from the `main` branch. After changing the site, run `pnpm build:pages` and commit the updated `docs/` directory with the source changes. In the repository’s Pages settings, select the `main` branch and `/docs` directory as the publishing source.

## Source imagery

The supplied archive contains 230 numbered JPEG frames at 848 × 478. Frames 001–170 show the exterior and frames 171–230 show the door and cockpit reveal. The original archive and standalone logo remain in the project root. Extracted originals are in `assets/vehicles/` and the logo source is in `assets/brand/`.

The site uses responsive WebP derivatives in `public/vehicles/` and `public/brand/`. Full source dimensions are retained in the full-size derivatives. No frame has been enlarged to claim 4K quality. To regenerate the derivatives, run

```sh
pnpm images:prepare
```

The renderer uses scroll position to select frames in either direction. It limits concurrent decoding and keeps a bounded cache, releasing decoded frames when a scene leaves the viewport. Reduced-motion settings show a still scene.

## Configurations

Only Phantom Black with Wolf Fury has matching vehicle imagery in the supplied files. The other options remain selectable as requested configurations, with a clear notice and the supplied configuration displayed until matching imagery is available. Artwork cards for unavailable designs are design samples.

To add a supported combination

1. Place consecutively numbered JPEGs in `assets/vehicles/<paint-id>/<artwork-id>/exterior/`. Keep the camera positions and dimensions consistent across matching sequences.
2. Run `pnpm images:prepare`. The script creates full-size and responsive variants without enlarging the originals.
3. Register the combination in `src/vehicle.js` under `configurations`. Set its first and last frame numbers, source width, poster frame and five gallery frame numbers. Add new paint or artwork entries to the corresponding lists if needed.
4. Run the browser checks and verify the new combination in the hero, exterior scene, configurator and gallery.

## Verification

The browser checks require an installed Google Chrome. Set `CHROME_PATH` to use another compatible Chrome executable.

```sh
pnpm verify
pnpm verify:lighthouse
```

The checks build and serve the production site locally, exercise desktop and mobile controls, test forward and reverse scrolling, check all paint and artwork combinations, and test reduced motion and a throttled mobile connection. Screenshots and the optional Lighthouse JSON report are saved in `.work/`.

The contact dialog prepares a copyable email draft. Add a studio contact address in the email application, or configure a real recipient in the `Footer` component before publishing.

VELOCITY X is an independent, unofficial concept and has no affiliation with or endorsement from BMW.
