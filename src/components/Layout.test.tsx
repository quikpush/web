// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n";
import { Layout } from "./Layout";

describe("Layout", () =>
{
    afterEach(() =>
    {
        window.history.replaceState(null, "", "/");
    });

    it("scrolls to the anchor in the address once the page is rendered", () =>
    {
        const scrolled = vi.fn();
        Element.prototype.scrollIntoView = function scrollIntoView(this: Element): void
        {
            scrolled(this.id);
        };
        window.history.replaceState(null, "", "/#features");

        render(<I18nProvider initialLanguage="en"><Layout title="Test"><section id="features" /></Layout></I18nProvider>);

        expect(scrolled).toHaveBeenCalledExactlyOnceWith("features");
    });
});
