## Project
The QuikPush website for quikpu.sh: a static multi-page site (landing page, sign in, register, dashboard, error, 404, privacy policy) in English and French. It talks to the QuikPush API at api.quikpu.sh for accounts, sessions, messages, devices and access tokens; the endpoints are in README.md. Vite, React, TypeScript (strict), Tailwind v4, Vitest, ESLint. Served by Apache behind a TLS proxy (deploy/apache/quikpu.sh.conf) with a strict Content Security Policy. Licensed under AGPL-3.0-only with an attribution term in NOTICE.

## Approach
- Read existing files before writing. Don't re-read unless changed.
- Thorough in reasoning, concise in output.
- Skip files over 100KB unless required.
- No sycophantic openers or closing fluff.
- No emojis or em-dashes, anywhere (code, comments, docs, commit messages, pull requests).
- Do not guess APIs, versions, flags, commit SHAs, or package names. Verify by reading code or docs before asserting.
- Keep dependencies to what is needed: no router, no i18n library, no component library, no analytics.

## Hard rules
- A human is in control of everything. No automated submissions: commit, push or open a pull request only when the user explicitly asks for that action in the current conversation. Never merge, never enable auto-merge.
- Never commit, push or merge to `master` or `main`. Create a branch from `master` first; changes land through a reviewed pull request that a human squashes and merges.
- The Content Security Policy allows only same-origin script, style and font: no inline script or style, no `style` attributes or React `style` props, no remote assets, no `dangerouslySetInnerHTML`. Change `deploy/apache/quikpu.sh.conf` in the same change if a page needs more.
- Treat API responses as untrusted: check their shape. Never send cookies, never log a session token, and never put a token or username in a URL or reflect a query value in a page.
- Changes to the privacy policy are emailed to the users first and added to its changelog.

## Coding standards
- TypeScript, strict. 4 spaces, Allman braces, braces always on control flow, semicolons, `const` over `let`, never `var`, `===` only, no nested ternaries. ESLint enforces this: run `npm run lint`.
- PascalCase components and types, camelCase functions and variables, UPPER_SNAKE_CASE constants. Component files are PascalCase.tsx, other files camelCase.ts. Explicit return types on exported functions. No `any`, no non-null `!`.
- Doc comments `/** */` with `@brief` on exported items, short.
- Every new .ts, .tsx and .css file starts with the copyright header below, then one blank line (CSS uses a `/* */` block). `${YEAR}` is the current year when the file is created and is never updated. `${AUTHOR}` is the full name of the user who asked for the file (take it from `git config user.name`), never Claude or another AI. Do not change the header of an existing file. Never add it to generated or third-party code.
  ```ts
  // Copyright (c) ${YEAR} ${AUTHOR}
  // This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
  // SPDX-License-Identifier: AGPL-3.0-only
  ```
- Every user-facing string exists in English and French. French is Canadian French, formal "vous". The French dictionaries must have the same keys (the types enforce it).

## Build
- `npm ci`, then `npm run dev` to develop and `npm run build` to build into `dist/`.
- Before asking for a review run `npm run lint`, `npm run typecheck` and `npm test`.
- `VITE_API_BASE_URL` overrides the API base URL at build time (see README.md).

## Git
- Branches: `feat/<topic>`, `fix/<topic>`, `hotfix/<topic>`, `docs/<topic>` (documentation only), created from `master`.
- Every change reaches `master` through a reviewed pull request, squashed on merge.
- Keep existing line endings.
