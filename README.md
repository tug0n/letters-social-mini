# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Deploy to GitHub Pages

Run `npm install`, then `npm run deploy`. In the repository settings, choose **Pages** and set the source to the `gh-pages` branch and `/ (root)`.

The app also loads and submits demo posts through JSONPlaceholder. GitHub Pages is static hosting, so accounts and post interactions are saved only in the current browser; they are not shared between visitors. JSONPlaceholder does not permanently save submitted posts.

API demo posts are no longer loaded automatically. The manual refresh control is available only to accounts with the `admin` role. A local development admin account is seeded for testing; do not reuse its test credentials in a production deployment. GitHub Pages does not use the development server's seeded accounts.

After an admin loads API posts, the post list and its visibility toggle are saved in that browser and apply to every account using that browser. Browser-local storage does not synchronize data across different devices or browsers.
