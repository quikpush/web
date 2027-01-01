# QuikPush Web

The quikpu.sh website for QuikPush. It explains the service and lets people create an
account, sign in, send a message to their devices, manage their access tokens, and delete
their account. It is a static site: Vite builds one HTML page per page, each with a small
React script, and any web server can host the result.

## Status

Early development. The pages are in English and French. The site only talks to the
QuikPush API; it has no backend of its own.

## Pages

| Page | Purpose |
|------|---------|
| `index.html` | Landing page |
| `api.html` | API reference, read from the OpenAPI file of the server |
| `docs/index.html` | Documentation: the list of entries |
| `docs/api-call-limits.html` | Documentation entry: which API call limits are enforced |
| `docs/uptime-kuma.html` | Documentation entry: how to set up QuikPush in Uptime Kuma |
| `login.html` | Sign in |
| `register.html` | Create an account |
| `dashboard.html` | The signed-in account: usage, send a message, access tokens, devices, log out and account deletion |
| `error.html` | Shown when the API is down, and for server errors from Apache |
| `404.html` | Page not found |
| `privacy-policy.html` | The privacy policy |

The language follows the browser on the first visit. The switcher in the header
overrides it and the choice is kept in the browser.

## Develop

You need Node.js 22 (22.12 or newer), 24 or 26, and npm.

```
npm ci
npm run dev
```

Set `VITE_API_BASE_URL` to use another API than `https://api.quikpu.sh`. Vite reads it
when it builds, so it also needs to be set for `npm run build`:

```
VITE_API_BASE_URL=http://localhost:8080 npm run dev
```

The server of that API must allow the origin of the dev server (see "Server needs").

## Test

```
npm run lint
npm run typecheck
npm test
```

The tests use Vitest, Testing Library and jsdom.

## Build

```
npm run build
```

The site goes to `dist/`. Hashed files are in `dist/assets/`.

The pages are served with a strict Content Security Policy, so the source has no inline
script or style, no remote assets and no `style` attributes. Fonts are self-hosted.

## Deploy

1. CI publishes the build of `master` as `quikpush-web.tar.gz` in the `latest` prerelease
   (https://github.com/quikpush/web/releases/tag/latest): extract it into
   `/var/www/quikpu.sh`. Or build the site locally and copy `dist/` there.
   Pushing a `vX.Y.Z` tag on `master`, matching the version in `package.json`, creates a
   draft release with the same package. Publishing the draft release triggers the GitLab
   pipeline that deploys it to the server.
2. Enable the modules and the virtual host, which is in
   [deploy/apache/quikpu.sh.conf](deploy/apache/quikpu.sh.conf):

   ```
   a2enmod headers deflate filter alias
   cp deploy/apache/quikpu.sh.conf /etc/apache2/sites-available/
   a2ensite quikpu.sh
   apachectl configtest && systemctl reload apache2
   ```

TLS must end in front of Apache, in a proxy or load balancer: the virtual host listens
on port 80. It sends the security headers, caches `/assets/` for a year, redirects
`www.quikpu.sh` to `https://quikpu.sh`, and logs no IP addresses. The proxy in front
must be set the same way, or its logs keep the addresses.

## Server needs

The API at `VITE_API_BASE_URL` must answer cross-origin requests from
`https://quikpu.sh`:

- Allowed origin: `https://quikpu.sh`
- Allowed methods: `POST`, `PUT` and `DELETE`, and `OPTIONS` for the preflight
- Allowed headers: `Authorization` and `Content-Type`
- No credentials: the site never sends cookies

The push server does this for the origins in `allowed_origins` of its `server.toml`, which
is empty by default. Its OpenAPI files can be read from any origin.

It uses these endpoints:

| Endpoint | Used for |
|----------|----------|
| `POST /v1/auth/login` | Sign in |
| `POST /v1/auth/register` | Create an account |
| `POST /v1/auth/logout` | Log out |
| `POST /v1/auth/validate` | Check a stored session when the dashboard opens |
| `GET /v1/auth/tokens` | List the access tokens |
| `POST /v1/auth/tokens` | Create an access token |
| `DELETE /v1/auth/tokens/{token-id}` | Delete an access token |
| `GET /v1/devices` | List the registered devices, also to exclude one from a message |
| `PUT /v1/devices` | Register the browser as a device, to receive notifications. Repeated when the dashboard opens, at most once an hour |
| `DELETE /v1/devices` | Remove the browser from the devices |
| `GET /v1/vapid/public-key` | Get the public key that the browser needs to subscribe to notifications |
| `POST /v1/messages` | Send a message to the devices of the account |
| `GET /v1/users/me/usage` | Show the limits, and the messages and API calls per hour, day or month |
| `DELETE /v1/users/me` | Delete the account |
| `GET /openapi.yaml`, `GET /openapi.fr.yaml` | Show the API reference in English or French |

The endpoints that need a bearer token accept a session token or an API key (an access token
from the dashboard), except `POST /v1/auth/logout` and `POST /v1/auth/validate`, which accept
only a session token. An API key also needs the permission for the endpoint.

## Access tokens

The dashboard creates, lists and deletes access tokens. The API returns a new token only
once, so the page shows it until it is dismissed and never stores it.

The API takes the permissions of a token as a number. The site adds up these bits, and the
server must give them the same meaning:

| Bit | Permission |
|-----|------------|
| `0x1` | Read the account |
| `0x2` | Write the account |
| `0x4` | Send messages |

A token expires at the start of the chosen day, in the time zone of the browser, or never.

## Documentation

Every entry of the documentation is its own page, with a sidebar and breadcrumbs. To add one:

1. Copy an HTML file in `docs/`, and set its title, its description and the `data-doc` name.
2. Add the file to `PAGES` in `vite.config.ts`, and the name and path to `DOC_PATHS` in `src/navigation.ts`.
3. Put the name in a category in `src/pages/docs/sidebar.ts`.
4. Write the text in English and French in `src/pages/docs/strings.ts`. The optional `steps` are shown as a
   numbered list. A `[label](key)` marker becomes a link to the `key` of `LINKS` in `src/pages/docs/DocsPage.tsx`.

## Privacy policy

The policy is a promise to the people who use the service. When it changes, the change
is emailed to the users first, and added to the changelog of the policy page
(in English and in French) in the same pull request.

## License

Copyright (C) 2026 Michael Filion and contributors

Licensed under the [GNU Affero General Public License v3.0](LICENSE)
(`AGPL-3.0-only`), with an additional attribution term in [NOTICE](NOTICE).

In short:

- Commercial use is allowed.
- The attribution in `NOTICE` must be preserved.
- If you distribute a modified version, or let users interact with one over a
  network, you must offer those users its complete source code under the same
  license.

This summary is for convenience only. `LICENSE` and `NOTICE` are the binding
terms.
