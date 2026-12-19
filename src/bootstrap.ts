// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { createElement, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { I18nProvider } from "./i18n";
import "./styles/site.css";

/**
 * @brief Mounts a page into the #root element of its HTML file, inside the language provider, and loads the shared CSS.
 * @param page The page component element, for example createElement(LoginPage) or <LoginPage />.
 * @throws Error when the HTML file has no #root element.
 */
export function mountPage(page: ReactElement): void
{
    const root = document.getElementById("root");
    if (root === null)
    {
        throw new Error("The page has no #root element.");
    }
    // A page restored by the Back button keeps its old state, such as a busy form or a dashboard after logout.
    window.addEventListener("pageshow", (event) =>
    {
        if (event.persisted)
        {
            window.location.reload();
        }
    });

    createRoot(root).render(createElement(I18nProvider, null, page));
}
