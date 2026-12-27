# FlowBoard

An Angular portfolio demo of a sprint board. Search and filter tasks, edit a card, and return to the same board view. All tasks, people, and dashboard figures are fictional. There is no backend, sign-in, or API key. This AI-assisted portfolio demonstration uses localStorage to retain sample cards and filters across reloads on the same browser and origin. It contains original demo code and synthetic data, not a client project.

![Filter Growth OS, edit a card, and return to the same filtered board](public/screenshots/filter-edit.gif)

## Try the workflow

1. Set **Project** to **Growth OS**.
2. Search for **analytics** and open **Create onboarding analytics**.
3. Rename it to **Ship onboarding analytics**, change its status to **Review**, and save.
4. The renamed card appears in **Review**. The project and search filters stay applied.
5. Reload the page to see the updated card and preserved filters. Use **Reset demo** and confirm to restore the initial board.

## Implementation notes

- Angular standalone component and Signals keep board filters, task data and the temporary edit draft separate.
- A native modal dialog supports Escape and labelled form controls. Cancel discards the draft, and whitespace-only titles cannot be saved.
- Versioned storage validates card fields, unique IDs, statuses and priorities. Invalid saved cards or unsupported versions recover to the sample board; invalid filters reset independently while valid cards are retained.
- A storage-status indicator explains when changes are saved or when browser storage is unavailable. Reset requires confirmation and only affects this app's storage key.
- Playwright covers the card editing and cancellation workflows, reload persistence, moves, confirmed reset, stale/corrupt state recovery, invalid filters and denied storage.
- Cucumber.js adds readable Gherkin acceptance scenarios for filtered edits, reload persistence, whitespace validation, cancellation and malformed storage recovery. The step definitions use Playwright to interact with a real Chromium browser and a fresh browser context for each scenario.

## Limitations

This is a local-only demo: no server, database, authentication, synchronization, encryption, or multi-user concurrency handling. Private browsing, disabled storage, clearing site data, or switching browsers/origins can remove or prevent saved changes. The illustrative dashboard figures remain fictional. With multiple tabs, the most recent local write wins; changes are not synchronized live.

## Run locally

Requires Node.js 22 and npm.

```sh
npm ci
npm start
```

Open `http://localhost:4200`.

```sh
npm run build
npm run test:unit
npx playwright install chromium
npm run test:e2e
npm run test:bdd
```

GitHub Actions runs the production build, storage unit tests, Playwright suite and Cucumber browser scenarios on pushes and pull requests. The Cucumber suite starts its own Angular dev server on port 4300 and closes it after the run. Use `npm run test:bdd -- --dry-run` to validate Gherkin step binding without starting the app or browser; a dry run is not an end-to-end execution.

## Publish the demo

In repository **Settings → Pages**, choose **GitHub Actions** as the source. Then run **Deploy portfolio demo** from the **Actions** tab on `main`. The workflow builds with the project base path, loads the compiled app in Chromium to verify it, and captures desktop and mobile screenshots before deploying only the compiled site. The deployment run shows the published URL.

After a successful deployment:

- [Live demo](https://itsfahadmughal.github.io/angular-flowboard/)
- [Desktop screenshot](https://itsfahadmughal.github.io/angular-flowboard/screenshots/demo-desktop.png)
- [Mobile screenshot](https://itsfahadmughal.github.io/angular-flowboard/screenshots/demo-mobile.png)

The screenshots are also available as the `demo-screenshots` artifact of the deployment workflow.
