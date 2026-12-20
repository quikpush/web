// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
    plugins: [react()],
    // Swagger UI brings its own copy of React when it is loaded the way Node does, so it is loaded as in the browser.
    resolve: { alias: { "#swagger-ui": resolve(import.meta.dirname, "node_modules/swagger-ui-react/swagger-ui-es-bundle-core.js") } },
    test: {
        server: { deps: { inline: ["swagger-ui-react"] } },
        environment: "jsdom",
        setupFiles: ["./src/test/setup.ts"],
        include: ["src/**/*.test.{ts,tsx}"],
        restoreMocks: true,
    },
});
