# Local development

Run these commands from the repository root. See [Runtime variables](runtime-variables.md) for environment configuration.

```bash
npm install
npm run dev
```

Production build and validation (Node.js 22.13.0 or newer):

```bash
npm run build
npm run typecheck
npm test
npx playwright install chromium webkit
npm run test:browser
```

`npm test` rebuilds the site. Browser tests use Chromium for desktop/phone interactions and WebKit for responsive layout and phone slider/drag checks. They use the most recent production build and start a server on `127.0.0.1:4173`, reusing an existing server there outside CI. Stop any stale server before testing a new build. Avoid rebuilding the shared `dist` directory while a production preview or browser check is running: the server can retain references to removed asset filenames. Use `npm run start` separately to preview the production site manually.

To test the streamed guestbook against the actual Workers runtime after building, run `GUESTBOOK_WORKER_TEST=1 npx playwright test --config tests/browser/guestbook-streaming.config.ts`. It starts a loopback-only Worker on port 4191, resets a separate disposable test store, seeds 16 fixture entries, and delays storage reads to check streaming. It does not use the normal development guestbook or production. The Node preview cannot supply native Workers bindings and exercises the browser-fetch fallback instead.

Run `npm run privacy:strip-gallery-metadata` after adding gallery or postcard JPEGs. It losslessly removes EXIF, XMP, IPTC, comments, and other nonessential application metadata while preserving image pixels, JFIF data, and colour profiles.

The website résumé source is `resume/resume.tex`. To rebuild `public/resume.pdf`, run `tectonic resume/resume.tex --outdir public` from the repository root, then confirm the PDF remains one page and inspect its layout before committing.

For Places, edit `src/app/side-quests/place-postcards-data.ts` and put original JPEGs in `public/postcard-photos/`. Run `npm run images:build` after replacing photos while the dev server is running; `predev` generates images on initial setup and otherwise reuses the generated files. Run `npm run images:build` after changing photos or sticker artwork; `prebuild` always regenerates assets for production. See [Places postcards](places.md) for the fields and crop controls.
