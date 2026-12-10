# Playwright E2E

## Local (default)

From `front-end`:

```powershell
npm run test:e2e
npm run test:e2e -- --project=mobile-safari
npm run test:e2e:ui
npm run test:e2e:report
```

Install dependencies in both `front-end` and `back-end` first. Install Playwright browsers (`npx playwright install`); Desktop Chrome uses installed Google Chrome, while Mobile Chrome uses bundled Chromium. Local ports **4174** (Vite) and **5174** (API/Socket.IO) must be free. The harness deliberately does not reuse an existing app server.

The test harness reads `E2E_MONGO_URI`, falling back to `back-end/.env`'s `MONGO_URI`, without printing either value. It **always overrides the database name** with its own random `chat_e2e_<24 hex characters>`. Prefer a dedicated test MongoDB cluster/user. The database user must be able to create indexes and drop this temporary database. The harness never uses the database name from the URI.

Each run creates three randomly credentialed accounts per browser project, a friendship, one direct conversation and 45 history messages. A/B test messaging and appearance; C tests login/logout without revoking the other tests' sessions. Credentials and cookie states are passed in memory, not checked into source or written to auth files. The actual backend auth, CSRF, rate limits, persistence and Socket.IO are used; there are no mocked API responses.

Normal completion (including assertion failures) closes the two servers and deletes only that run's exact database after checking its name. The terminal confirms cleanup. A forced process kill/power failure can leave a `chat_e2e_…` database: verify the run's exact logged name before manually removing it. Never delete arbitrary databases by prefix.

## Browser matrix and coverage

- `desktop-chrome`: installed Google Chrome.
- `desktop-firefox`: Playwright Firefox.
- `desktop-webkit`: Playwright WebKit, not the installed Safari application.
- `mobile-chrome`: Pixel 5 viewport/touch emulation in Chromium.
- `mobile-safari`: iPhone 13 viewport/touch emulation in WebKit.

Each project runs authentication (UI login/logout, reload, refresh-cookie recovery), two-session realtime messaging, every preset, Custom in both modes, all six Themes, rendered colors, loaded background assets, reload persistence, horizontal-overflow checks, scrolling/jump-to-latest and profile/modal stacking. Desktop adds hover/dropdown checks. Mobile adds long-press reactions and own/received action visibility.

Every test resets only account A's appearance to Violet through the real API. Each Theme has an independent case so a broken picker selection does not skip the rest of the theme catalog. An independent `entry` test checks automatic scroll-to-latest on opening a conversation. Other cases explicitly position the message container at the bottom during setup so that an entry-scroll defect cannot mask unrelated coverage.

Mobile Chromium long press uses CDP native browser touch input. WebKit long press uses synthetic touch-pointer events because Playwright does not expose a cross-browser hold gesture API. Scroll-position tests manipulate the real scroll container; they do not validate physical swipe inertia. **These tests do not establish compatibility with a real iPhone**, Safari OS integration, its virtual keyboard, safe-area behavior, performance or native touch callouts. Test those on hardware too.

## Deployed staging

Only use a dedicated staging deployment with a separate database. Existing production frontend/backend hostnames are explicitly blocked. Other hostnames cannot automatically be proven non-production; the staging opt-in is your confirmation that the URLs and accounts are isolated.

Set process environment variables (no credentials in committed code):

```powershell
$env:E2E_TARGET='staging'
$env:E2E_BASE_URL='https://YOUR-STAGING-FRONTEND'
$env:E2E_API_URL='https://YOUR-STAGING-API'
$env:E2E_ALLOW_STAGING_WRITES='1'
$env:E2E_ACCOUNTS_FILE='C:\private\e2e-accounts.json'
npm run test:e2e
```

The account JSON is an object keyed by all five project names above. Every entry has `a`, `b`, `c` (each `{ "id": "USER_ID", "name": "E2E display name", "email": "TEST_EMAIL", "password": "TEST_PASSWORD" }`) and `conversationId`. Supply real **test-only** values through the private file. Use distinct users for every project; A/B must be friends and have the specified direct conversation with at least 45 alternating text messages to exercise scrolling. C is reserved for UI login/logout. Store the file outside Git; `front-end/e2e-accounts*.json` is ignored as an additional safeguard.

Staging tests create messages and change A's appearance. They do **not** delete users or reset/drop the remote database. Re-seed/reset the dedicated staging dataset using your staging maintenance process. Cookies must already work between those two deployment origins; tests should expose third-party-cookie failures, not work around them.

## Reports and failure artifacts

`playwright-report/index.html` groups results by browser project and named test steps. `test-results/results.json` is machine-readable. Failed tests retain screenshots, video and trace even on the first attempt; retries are disabled so failures are not hidden. Unexpected page errors and HTTP 5xx responses are attached as `runtime-errors`. Open traces from the HTML report or with `npx playwright show-trace PATH_TO_TRACE.zip`.

Reports/traces can contain test credentials, cookies, request bodies and screenshots. They are Git-ignored. Do not publish them publicly, especially for staging; use restricted artifact access and rotate test credentials if shared. Expected guest `/auth/me` 401 responses are not classified as application crashes.

Vitest remains separate (`npm test`, `test/**/*.test.*`); Playwright discovers only `tests/**/*.spec.js`. UI/business source files are not changed by this test setup.

The installer-generated workflow under `front-end/.github/` is not active in a repository whose root is the parent directory. Automatic GitHub Actions execution is not enabled here. A future CI workflow needs both packages installed, all browser dependencies (including Chrome), and a separate test database secret.
