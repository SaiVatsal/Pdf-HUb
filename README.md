# PDF tools

An installable, static web app for working with PDFs on a phone or computer. The launcher has 43 tools with a short label below each icon. All listed operations run in the browser. There is no sign-in, upload endpoint, credit system, Android SDK or per-use service quota.

## Install and use offline

1. Open the app's HTTPS address while connected. Wait for **Ready offline**.
2. Select **Install**. If the browser uses its own install menu, choose **Install app** or **Add to Home Screen**. On iPhone or iPad, use Safari's Share menu.
3. Open the saved icon. Pick a file, run a tool and save the result from the download link.

The initial download caches the app, tool pages, fonts and PDF engines. Your selected documents stay in memory and downloaded files go to the location your browser uses for downloads. Clearing site data or browser storage eviction can require another online visit. Browser memory and file-size limits still apply. The app accepts up to 40 nonempty input files, 24 MB each and 48 MB combined.

## Run locally

Use Node.js 24 or newer and npm. Run these commands in the repository root.

```sh
npm ci
npm run build
npm run start -w apps/web -- --listen tcp://127.0.0.1:4174
```

Open http://localhost:4174 on that computer. Development mode is available with `npm run dev`. Use the production build to test offline installation.

## Share with friends

Upload the **contents** of `apps/web/out/` to the root of an HTTPS static site. Include the underscore-prefixed directories, manifest, icons and `sw.js`. Configure directory requests to serve their own `index.html` and serve JavaScript modules and WebAssembly with the correct MIME types. Use a dedicated origin or a custom domain. The exported paths assume the app is hosted at the domain root. A GitHub repository page is the source link. A hosted HTTPS site provides the install link for phones.

## Tools

Create PDFs from images or plain text. Merge, split, reorder, rotate, crop and resize pages. Add text, images, signatures and annotations. Fill forms, redact a region, render pages as images, export selectable text and run local workflows. Local text extraction requires a selectable text layer. Some tools rasterize pages and remove interactive features. File selection and output screens explain the relevant behavior.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run e2e
```

The Chromium suite covers mobile layout, accessibility, localized navigation, image conversion, redaction, rendering and an offline cold launch. The offline test closes the online page, disables the network, opens the launcher again and exercises tools the user has never visited.
