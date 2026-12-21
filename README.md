# FlowBoard

An Angular portfolio demo of a sprint board. Search and filter tasks, edit a card, and return to the same board view. All tasks, people, and dashboard figures are fictional. There is no backend, sign-in, or API key. Edits are kept in memory and reset on refresh.

![Filter Growth OS, edit a card, and return to the same filtered board](public/screenshots/filter-edit.gif)

## Try the workflow

1. Set **Project** to **Growth OS**.
2. Search for **analytics** and open **Create onboarding analytics**.
3. Rename it to **Ship onboarding analytics**, change its status to **Review**, and save.
4. The renamed card appears in **Review**. The project and search filters stay applied.

## Implementation notes

- Angular standalone component and Signals keep board filters, task data and the temporary edit draft separate.
- A native modal dialog supports Escape and labelled form controls. Cancel discards the draft, and whitespace-only titles cannot be saved.
- Playwright covers the saved card moving to the right column, both filters remaining in place, and cancelling an invalid edit.

## Run locally

Requires Node.js 22 and npm.

```sh
npm ci
npm start
```

Open `http://localhost:4200`.

```sh
npm run build
npx playwright install chromium
npm run test:e2e
```

GitHub Actions runs the production build and the Playwright suite on pushes and pull requests.

## Publish the demo

In repository **Settings → Pages**, choose **GitHub Actions** as the source. Then run **Deploy portfolio demo** from the **Actions** tab on `main`. The workflow builds with the project base path and deploys only the compiled site. The deployment run shows the published URL.
