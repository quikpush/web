// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { render } from "@testing-library/react";
import { expect, vi, type Mock, type MockInstance } from "vitest";
import { I18nProvider, type Language } from "../../i18n";
import { browserNavigation } from "../../navigation";
import { type ReactElement } from "react";

/** @brief A fake session token. Tests assert that it never reaches a URL. */
export const TEST_TOKEN = "tok-secret-0123456789";

/** @brief The username used by the tests. */
export const TEST_USERNAME = "alice";

/** @brief The username used by the tests. */
export const TEST_USERID = "292c30fe-d2b4-4f0c-9b2c-2f29f2db23e3";

/** @brief What the fake API answers: a response, a pending promise, or an error to simulate a network failure. */
export type ApiAnswer = Response | Promise<Response> | Error;

/** @brief Answers of a fake API, by "METHOD /path". */
export type ApiRoutes = Readonly<Record<string, ApiAnswer>>;

/**
 * @brief Builds a JSON response.
 * @param status The HTTP status.
 * @param body The JSON body.
 */
export function jsonResponse(status: number, body: unknown = {}): Response
{
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/**
 * @brief Replaces fetch with a fake that answers from a route table. An unknown route fails the test.
 * @param routes Answers by "METHOD /path".
 */
export function mockApi(routes: ApiRoutes): Mock<typeof fetch>
{
    const fake = vi.fn<typeof fetch>((input, init) =>
    {
        const url = typeof input === "string" ? input : "";
        const key = `${init?.method ?? "GET"} ${new URL(url).pathname}`;
        const answer = routes[key];
        if (answer === undefined)
        {
            return Promise.reject(new Error(`Unexpected request: ${key}`));
        }
        if (answer instanceof Error)
        {
            return Promise.reject(answer);
        }
        return answer instanceof Response ? Promise.resolve(answer.clone()) : answer;
    });
    vi.stubGlobal("fetch", fake);
    return fake;
}

/**
 * @brief Counts the calls of a fake fetch to one route.
 * @param fake The mock from mockApi.
 * @param key "METHOD /path".
 */
export function callsTo(fake: Mock<typeof fetch>, key: string): number
{
    return fake.mock.calls.filter(([input, init]) => `${init?.method ?? "GET"} ${new URL(typeof input === "string" ? input : "").pathname}` === key).length;
}

/**
 * @brief Reads the JSON body of a recorded request.
 * @param fake The mock from mockApi.
 * @param index Which call.
 */
export function bodyOfCall(fake: Mock<typeof fetch>, index: number): unknown
{
    const body = fake.mock.calls[index]?.[1]?.body;
    return typeof body === "string" ? JSON.parse(body) : undefined;
}

/**
 * @brief Reads one header of a recorded request.
 * @param fake The mock from mockApi.
 * @param index Which call.
 * @param name The header name.
 */
export function headerOfCall(fake: Mock<typeof fetch>, index: number, name: string): string | undefined
{
    const headers = fake.mock.calls[index]?.[1]?.headers;
    if (headers === undefined || Array.isArray(headers) || headers instanceof Headers)
    {
        return undefined;
    }
    return headers[name];
}

/**
 * @brief Stops browserNavigation.assign from navigating and records the calls.
 */
export function spyOnNavigation(): MockInstance<(url: string) => void>
{
    return vi.spyOn(browserNavigation, "assign").mockImplementation(() => undefined);
}

/**
 * @brief Fails when any URL that was navigated to contains one of the secrets.
 * @param assign The spy from spyOnNavigation.
 * @param secrets Values that must never appear in a URL, such as the token and the username.
 */
export function expectNoSecretsInUrls(assign: MockInstance<(url: string) => void>, secrets: readonly string[]): void
{
    for (const [url] of assign.mock.calls)
    {
        for (const secret of secrets)
        {
            expect(url).not.toContain(secret);
        }
    }
}

/**
 * @brief Renders a page inside the language provider.
 * @param page The page element.
 * @param language The language to start in.
 */
export function renderPage(page: ReactElement, language: Language = "en"): void
{
    render(<I18nProvider initialLanguage={language}>{page}</I18nProvider>);
}

/**
 * @brief A promise that is settled by hand, to keep a request pending.
 */
export function deferred<T>(): { readonly promise: Promise<T>; readonly resolve: (value: T) => void }
{
    let resolve: (value: T) => void = () => undefined;
    const promise = new Promise<T>((done) =>
    {
        resolve = done;
    });
    return { promise, resolve };
}
