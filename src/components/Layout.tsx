// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, type ReactElement, type ReactNode } from "react";
import { useCommon, useDocumentMeta } from "../i18n";
import { Footer } from "./Footer";
import { Header } from "./Header";

/** @brief Props of Layout. */
export interface LayoutProps
{
    /** @brief The full document title, already translated. */
    readonly title: string;
    /** @brief Optional meta description, already translated. */
    readonly description?: string | undefined;
    readonly children?: ReactNode;
}

/**
 * @brief The frame of every page: skip link, header, main landmark and footer. Sets document.title.
 * Put an h1 inside the children. The main element has id="main" and is the skip link target.
 */
export function Layout({ title, description, children }: LayoutProps): ReactElement
{
    const common = useCommon();
    useDocumentMeta(title, description);

    useEffect(() =>
    {
        // The browser looks for the #anchor before React has rendered it, so it is scrolled to here.
        const id = window.location.hash.slice(1);
        if (id !== "")
        {
            document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
        }
    }, []);
    return (
        <div className="flex min-h-screen flex-col">
            <a
                href="#main"
                className="sr-only rounded-control bg-brand px-4 py-2 font-medium text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
            >
                {common.skipToContent}
            </a>
            <Header />
            <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
                {children}
            </main>
            <Footer />
        </div>
    );
}
