// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, vi } from "vitest";
import {
    PAGE_PATHS,
    browserNavigation,
    buildErrorUrl,
    isErrorCode,
    isErrorSource,
    navigateTo,
    navigateToError,
    parseErrorParams,
    retryPathFor,
} from "./navigation";

describe("error page allowlists", () =>
{
    it("accepts only listed codes and sources", () =>
    {
        expect(isErrorCode("unavailable")).toBe(true);
        expect(isErrorCode("unexpected")).toBe(true);
        expect(isErrorCode("<script>")).toBe(false);
        expect(isErrorCode(null)).toBe(false);
        expect(isErrorSource("login")).toBe(true);
        expect(isErrorSource("register")).toBe(true);
        expect(isErrorSource("dashboard")).toBe(true);
        expect(isErrorSource("index")).toBe(true);
        expect(isErrorSource("https://evil.example")).toBe(false);
        expect(isErrorSource("privacy-policy")).toBe(false);
    });

    it("builds the error URL", () =>
    {
        expect(buildErrorUrl("unavailable", "login")).toBe("/error.html?code=unavailable&from=login");
        expect(buildErrorUrl("unexpected")).toBe("/error.html?code=unexpected");
    });

    it("parses allowed values", () =>
    {
        expect(parseErrorParams("?code=unavailable&from=register")).toEqual({ code: "unavailable", from: "register" });
    });

    it.each([
        "",
        "?code=500",
        "?code=%3Cscript%3E&from=%2F%2Fevil.example",
        "?code=unavailable&from=javascript:alert(1)",
        "?code=UNAVAILABLE&from=Login",
        "?from=/login.html",
    ])("drops values outside the allowlists (%j)", (search) =>
    {
        const params = parseErrorParams(search);
        expect(params.from === null || ["login", "register", "dashboard", "index"].includes(params.from)).toBe(true);
        expect(params.code === null || ["unavailable", "unexpected"].includes(params.code)).toBe(true);
    });

    it("never produces a link from raw input", () =>
    {
        expect(retryPathFor(parseErrorParams("?from=//evil.example/x").from)).toBeNull();
        expect(retryPathFor(parseErrorParams("?from=login").from)).toBe(PAGE_PATHS.login);
        expect(retryPathFor("dashboard")).toBe("/dashboard.html");
        expect(retryPathFor("index")).toBe("/index.html");
        expect(retryPathFor(null)).toBeNull();
    });
});

describe("redirect helpers", () =>
{
    it("navigates to page paths and to the error page", () =>
    {
        const assign = vi.spyOn(browserNavigation, "assign").mockImplementation(() => undefined);
        navigateTo(PAGE_PATHS.dashboard);
        navigateToError("unavailable", "dashboard");
        expect(assign).toHaveBeenNthCalledWith(1, "/dashboard.html");
        expect(assign).toHaveBeenNthCalledWith(2, "/error.html?code=unavailable&from=dashboard");
    });
});
