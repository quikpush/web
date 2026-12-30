// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const PAGES = ["index", "login", "register", "dashboard", "api", "docs/index", "docs/api-call-limits", "docs/uptime-kuma", "error", "404", "privacy-policy"] as const;

const INPUTS: Record<string, string> = Object.fromEntries(
    PAGES.map((page) => [page, resolve(import.meta.dirname, `${page}.html`)]),
);

export default defineConfig({
    base: "/",
    plugins: [react(), tailwindcss()],
    server: {
        // The API refuses cross-origin requests from localhost, so the dev server forwards them.
        proxy: {
            "/v1": { target: "https://api.quikpu.sh", changeOrigin: true },
        },
    },
    build: {
        // Fonts and images must never become data: URLs, the CSP only allows data: for img-src.
        assetsInlineLimit: 0,
        // The CSP forbids inline styles, so the CSS is always emitted as a file.
        cssCodeSplit: true,
        rolldownOptions: {
            input: INPUTS,
        },
    },
});
