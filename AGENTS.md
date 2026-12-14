# Amami

Desktop Tezos wallet: Electron main/preload + React 19 renderer built by Vite 8.
Single npm package; `libs/*` are internal source libraries resolved through Vite
and TypeScript aliases.

## Commands

- Node >= 24, npm with `package-lock.json` (npm 12 pinned in `packageManager`).
- Dev: `npm run dev` (Vite on `:3000`) and `npm start` (Electron) in separate
  terminals. `npm start` runs the generated `build/electron.js`, so run
  `npm run build` once before it and again after editing `public/electron.js` or
  `public/preload.js`; `build/` is gitignored.
- Checks: `npm run check-types`, `npm run lint:ci`, `npm test`, `npm run build`,
  `npm run web:build`. `npm run lint` applies fixes. CI
  (`.github/workflows/test.yaml`) runs `lint:ci`, check-types, test, the
  renderer build and the landing build.
- Landing: `npm run web:dev` (Vite on `:3001`), `npm run web:build` (emits
  `web-build/`, gitignored) and `npm run web:preview`.
- Web deploy: `.github/workflows/web-deploy.yaml` builds the landing with LFS
  and deploys `web-build/` to the `amami` Cloudflare Pages project on pushes to
  `main` via Wrangler direct upload. Cloudflare Pages cannot clone this SHA-256
  repository, so keep automatic production deployments disabled in the project
  and pass `--branch=main`; the workflow needs the `CLOUDFLARE_API_TOKEN` and
  `CLOUDFLARE_ACCOUNT_ID` repository secrets.
- Tailwind classes: `npm run lint:tailwind` reports every
  `eslint-plugin-better-tailwindcss` rule and `npm run lint:tailwind:fix`
  applies every available fixer (`eslint.tailwind.config.mjs`).
- `check-types` uses TypeScript 7 through the `typescript-7` alias; the
  `typescript` package (and plain `npx tsc`) is the TypeScript 6 compatibility
  alias. Use the script.
- Tests: `npm test` is `TZ=CET vitest run`. Single file: `npm test -- <path>`;
  single project: `npm test -- --project=state`. Keep `TZ=CET` when running
  Vitest directly; date-sensitive tests depend on it. Coverage:
  `npm run test:coverage` (70% thresholds).
- Packaging: `npm run electron:package:<linux|mac|win>` packages `build/**`
  into `dist/`; build first. Release-please opens the release PR on `main`;
  merging it creates the `v*` tag, which triggers
  `.github/workflows/release.yaml` to run checks, package and publish unsigned
  artifacts.
- E2E: `npm run test:e2e` (or `test:e2e:ui`) runs Playwright using
  `playwright.config.ts` against `test/e2e/specs`. It reads `E2E_*` variables
  from `.env` (never exposed to the app bundle), runs `test/e2e/chain-setup.ts`
  and serves the production build on `127.0.0.1:3100`. Not part of the CI
  workflow.

## Layout / wiring

- Renderer entry `src/index.tsx` -> `src/Router.tsx`. `HashRouter` is required
  for the packaged `app://` protocol; do not switch to `BrowserRouter`.
- Electron sources are `public/electron.js` and `public/preload.js`. IPC changes
  touch the preload bridge, the `window.electronAPI` type in `src/global.d.ts`,
  and the main handler.
- Binary assets (PNG, ICO, fonts, audio/video) are tracked with Git LFS; run
  `git lfs install` after cloning. Text formats (SVG, JSON) stay in Git. Build
  workflows must checkout with `lfs: true`.
- `@amami/<name>` resolves to `libs/<name>/src/index.ts` via aliases in
  `vite.config.mts` and `tsconfig.json`; export each lib's public API from its
  `index.ts`. A new lib needs a Vite alias, a tsconfig path, and a Vitest
  project if it has tests.
- Styles: Tailwind 4 is CSS-first via `@tailwindcss/vite`; add tokens to
  `@theme` in `src/index.css`. `--color-*: initial` resets the default palette,
  so the available colors are the `@theme` tokens (`orange`, `green`, `purple`,
  `gray-*`, etc.). `cn()` concatenates classes; replace the base class when
  overriding instead of relying on conflicting utilities.
- Motion: `AppPreferences` writes `data-motion="full" | "reduced"` on `<html>`.
  `motion-safe:`/`motion-reduce:` are redefined in `src/index.css` to follow it,
  so use those variants for reduced-motion CSS. Never gate entrance
  `animation-name`s with `motion-safe:`: apply the `animate-*` class
  unconditionally and collapse its duration to `0.01ms` in reduced mode (see
  the dialog/drawer/content animations in `src/index.css`), otherwise toggling
  the setting replays every mounted entrance animation. Raw
  `@media (prefers-reduced-motion)` only applies while the attribute is absent
  (landing/hydration); keep `0.01ms` durations where JS awaits `animationend`.
- `src/` is the app shell (routes, views, app-specific components/hooks).
  Domain code is in `libs`: `state` (Redux), `tezos` (Taquito), `tzkt` (indexer
  API), `multisig`, `crypto`, `data-polling`, `baking-bad`, `utils`, `core`,
  `test-utils` (fixtures and test helpers), and `components` (shared UI kit in
  `libs/components/src/ui`).
- Landing: `web/` is a separate Vite entry (root `web/`, config
  `web/vite.config.mts`) that mounts the landing router at `/`, with the
  app-only legal views at `/tos` and `/privacypolicy`, plus `/derivation-path`
  and `/batch-csv` guides, and writes `web-build/`.
  It is not part of the wallet Router. Build the landing from the app's
  existing components, tokens, styles and brand assets (`libs/components`,
  `src/components`, `src/assets`, `src/index.css`) by default, so its visual
  language matches the wallet; reuse those pieces instead of duplicating
  colors, buttons, cards, icons or the logo. Keep the standalone bundle free of
  Redux, Taquito and Electron by importing the needed UI through the lightweight
  web re-exports (`src/views/web-ui.ts`, extend it as needed) or direct component
  modules rather than the full `@amami/components` barrel.
- Legal pages: `src/views/legal` is app-only copy. Update `PrivacyView` whenever
  a new external service, telemetry, or data flow is added. Fonts are
  self-hosted from npm via `@fontsource-variable/inter` and
  `@fontsource-variable/source-code-pro`, imported in `src/fonts.ts`; the first
  family in every font stack must be a bundled face (system families are
  last-resort fallbacks only). Keep the OFL notices in `public/fonts/OFL.txt`
  and `web/public/fonts/OFL.txt`.

## Code style

- File names are always in English: `kebab-case` for modules, `PascalCase` for
  components and pages.
- DRY, always. Never duplicate logic, markup, state or constants. Before
  writing anything new, search the codebase for an existing helper, component
  or constant and reuse it.
- Extract shared logic to `libs/` (domain) or `src/utils/` (app-only helpers),
  and reusable UI to `libs/components/src/ui` for primitives or
  `src/components/<Feature>/` for app components. Keep those helpers small and
  named for what they do, and prefer pure functions over inline logic.
- Keep components and pages under ~100 lines. When a file grows past that,
  split it into focused subcomponents rather than letting it grow; big
  orchestration files should mostly compose smaller pieces.

## Re-renders

- Every implementation must consider React re-renders: keep subscriptions
  narrow, keep references stable, and verify the render behavior of non-trivial
  UI or state changes before finishing.

## Commits

- Follow [Conventional Commits](https://www.conventionalcommits.org/):
  `<type>(<optional scope>): <description>`, e.g.
  `feat(send): add batch signing`. Use English, imperative, lowercase type.
- Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `ci`,
  `build`. Use `feat`/`fix` when behavior changes for the user; reserve
  `refactor` for changes that do not alter behavior, otherwise the change is
  missing from the release notes.
- Breaking changes: add `!` after the type/scope (`feat(api)!: ...`) or a
  `BREAKING CHANGE:` footer.
- release-please derives the version and changelog from these messages:
  `feat` bumps minor, `fix` bumps patch, breaking changes bump major (minor
  while < 1.0.0). `refactor`, `chore`, `docs`, `test`, `ci` and `build` do not
  create a release by themselves.
- With squash merges the PR title becomes the commit on `main`, so it must
  follow the same format.

## Persistence / tests

- Redux persistence has two stores (`root`, `accounts`) sharing `VERSION` in
  `libs/state/src/migrations.ts`. Any persisted-slice change needs a migration
  in the matching map and a `VERSION` bump; migrations may be async, and
  `identity` marks a no-op version. `makeStore()` is the non-persisted test
  store.
- Backups (`libs/state/src/hooks/backup.ts`): the exporter always writes the
  current `BACKUP_FORMAT_VERSION` (currently 3) as flat JSON
  `{ version, createdAt, appVersion, persist:accounts, persist:root }`. The V3
  exporter prunes `assets`, `tokens`, `errors`, `protocolSettings` and `session`
  from `persist:root` and stamps
  `_persist: {"version": VERSION, "rehydrated": true}` (as a JSON string, like
  every redux-persist value) on both slices so restoring does not replay old
  migrations. Import accepts only flat Amami backups: the current format
  version and legacy flat V2 (`version` absent or anything other than the
  current format version); Umami V1 (`recoveryPhrases`) and V2.1
  (`{ iv, salt, data }`) are rejected. It strips a UTF-8 BOM, drops `social`
  accounts and `defaultAccount`, filters `hiddenAccounts`, rejects
  `_persist.version > VERSION`, preserves older versions so pending migrations
  run on rehydration, and stamps the current `VERSION` on current-version
  payloads without `_persist`. Bumping the format means raising
  `BACKUP_FORMAT_VERSION`, adding the new dispatch/handling in `parseBackupFile`
  while keeping previous flat versions importable, and updating the tests and
  this section.
- Restore is only reachable from onboarding after offboarding (Settings only
  downloads backups). `restoreBackupFile` writes the two `persist:*` keys and
  clears `user_requirements_nonce`, `passwordAttempts` and `failedDecryptTime`
  (keeps `LEGACY_MIGRATION_FLAG`). `RestoreBackupFile` keeps its "replace
  wallet" confirmation as defensive code.
- Migrations must tolerate pruned or sparse slices (e.g.
  `draft.assets?.transfers?.["tez"]`, early return when `networks` is missing,
  `draft.settings ??= {}`) because restored backups rehydrate through
  `createAsyncMigrate`. Both migration maps need a key for every version
  `0..VERSION`; `migrations.test.ts` enforces this and runs all migrations
  against sparse state.
- Encrypted blobs (`EncryptedData` in `libs/crypto`) are self-describing:
  optional `kdf` (`KdfSpec`; absent means legacy PBKDF2-SHA256 600k) and
  `cipher` (`AES-256-GCM`). `encrypt()` writes `CURRENT_KDF`; `decrypt()`
  dispatches on the blob and only uses the legacy `mode` for blobs without
  `kdf`. To rotate the KDF add the algorithm in `libs/crypto/src/KDF.ts` and
  change `CURRENT_KDF`; `changeMnemonicPassword` re-encrypts every secret.
  Backup files are not whole-file encrypted; only the secret values inside are.
- Wallet secrets are encrypted: never log, snapshot, or commit mnemonics, secret
  keys, or passwords; use `@amami/test-utils` fixtures and `addTestAccount` from
  `@amami/state` in tests.
- Tests are co-located `*.test.ts(x)` and grouped into Vitest projects in
  `vite.config.mts`; `test/` contains the `sanitize-html` mock (Vitest aliases
  it in; it just strips tags) and the Playwright e2e suite in `test/e2e`.
  Desktop setup fixes the clock to 2023-03-27 and stubs browser APIs; stub
  `window.electronAPI` explicitly when needed.
- ESLint is the style gate. It enforces named React imports (no default
  `React`), inline type imports, sorted import members, and braces.
  React Compiler is enabled via `@rolldown/plugin-babel`, but it silently skips
  some components (e.g. destructuring defaults); don't assume every component
  is compiled.
