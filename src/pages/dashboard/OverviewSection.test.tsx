// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { type TimePeriod } from "../../components";
import { type Language } from "../../i18n";
import { TEST_TOKEN, TEST_USERID, TEST_USERNAME, deferred, jsonResponse, mockApi, renderPage, spyOnNavigation } from "../auth/testHelpers";
import { OverviewSection } from "./OverviewSection";
import { getUsage } from "./usage";

const ROW = { start: Math.floor(Date.now() / 1000), credential: "session", route: "POST /v1/messages", calls: 1, messages: 7 };

function usageBody(granularity: TimePeriod, changes: Readonly<Record<string, unknown>> = {}): Readonly<Record<string, unknown>>
{
    return {
        plan: "free",
        limits: { calls_per_minute: 60, calls_per_month: 100000, messages_per_day: 5000, messages_per_month: 25000 },
        current: { calls_this_month: 1200, messages_today: 40, messages_this_month: 310 },
        granularity,
        usage: [ROW],
        ...changes,
    };
}

/** Answers the calls in order, unlike mockApi which has one answer per path. */
function answerInOrder(...answers: (Response | Promise<Response>)[]): Mock<typeof fetch>
{
    const fake = vi.fn<typeof fetch>(() => Promise.resolve(answers.shift() ?? Promise.reject(new Error("Unexpected request"))));
    vi.stubGlobal("fetch", fake);
    return fake;
}

function requestedPeriods(fake: Mock<typeof fetch>): readonly (string | null)[]
{
    return fake.mock.calls.map(([input]) => new URL(typeof input === "string" ? input : "").searchParams.get("granularity"));
}

function renderOverview(language: Language = "en"): void
{
    renderPage(<OverviewSection session={{ username: TEST_USERNAME, token: TEST_TOKEN, userId: TEST_USERID, signedInAt: Date.now() }} refreshKey={0} />, language);
}

const MESSAGES_CHART = /chart of the messages/;
const CALLS_CHART = /chart of the API calls/;

const MESSAGES_CARD = "Messages over time";
const CALLS_CARD = "API calls over time";

function cardOf(name: string): HTMLElement
{
    return screen.getByRole("region", { name, hidden: true });
}

/** The rows of the table under a chart, with its header. It is in a closed details element, so it is hidden. */
function tableRows(card = MESSAGES_CARD): readonly HTMLElement[]
{
    return within(within(cardOf(card)).getByRole("table", { hidden: true })).getAllByRole("row", { hidden: true });
}

describe("getUsage", () =>
{
    it.each([
        ["another granularity", usageBody("hour")],
        ["no limits", usageBody("day", { limits: null })],
        ["no current usage", usageBody("day", { current: {} })],
        ["a row with a time no date can hold", usageBody("day", { usage: [{ ...ROW, start: 8.64e12 + 1 }] })],
        ["a row with messages that are not a number", usageBody("day", { usage: [{ ...ROW, messages: "7" }] })],
    ])("is unexpected on a 200 with %s", async (_name, body) =>
    {
        mockApi({ "GET /v1/users/me/usage": jsonResponse(200, body) });

        expect(await getUsage(TEST_TOKEN, "day")).toEqual({ kind: "unexpected" });
    });
});

describe("OverviewSection", () =>
{
    it("shows the usage, the limits and the days", async () =>
    {
        const api = answerInOrder(jsonResponse(200, usageBody("day")));
        renderOverview();

        expect(await screen.findByText("40 / 5,000")).toBeInTheDocument();
        expect(screen.getByText("310 / 25,000")).toBeInTheDocument();
        expect(screen.getByRole("img", { name: /Total: 7\./ })).toBeInTheDocument();
        expect(tableRows()).toHaveLength(35);
        expect(requestedPeriods(api)).toEqual(["day"]);
    });

    it("keeps the API calls closed until asked, with a chart that shares its period", async () =>
    {
        const row = { ...ROW, calls: 3 };
        const api = answerInOrder(jsonResponse(200, usageBody("day", { usage: [row, { ...row, route: "GET /v1/devices", messages: 0 }] })), jsonResponse(200, usageBody("month")));
        renderOverview();
        const summary = await screen.findByText("API calls", { selector: "summary" });
        const details = summary.closest("details");

        expect(details).not.toHaveAttribute("open");
        await userEvent.click(summary);
        expect(details).toHaveAttribute("open");
        expect(screen.getByText("1,200 / 100,000")).toBeInTheDocument();
        expect(screen.getByRole("img", { name: CALLS_CHART })).toHaveAccessibleName(/Total: 6\./);
        expect(screen.getByRole("img", { name: MESSAGES_CHART })).toHaveAccessibleName(/Total: 7\./);

        await userEvent.click(within(cardOf(CALLS_CARD)).getByRole("button", { name: "Per month" }));
        await waitFor(() =>
        {
            expect(tableRows(CALLS_CARD)).toHaveLength(14);
        });
        expect(tableRows()).toHaveLength(14);
        for (const card of [MESSAGES_CARD, CALLS_CARD])
        {
            expect(within(cardOf(card)).getByRole("button", { name: "Per month" })).toHaveAttribute("aria-pressed", "true");
        }
        expect(details).toHaveAttribute("open");
        expect(requestedPeriods(api)).toEqual(["day", "month"]);
    });

    it("links the API calls card to its documentation", async () =>
    {
        answerInOrder(jsonResponse(200, usageBody("day")));
        renderOverview();

        expect(await screen.findByRole("link", { name: /API call limits/ })).toHaveAttribute("href", "/docs/api-call-limits.html");
    });

    it("accepts a plan without a daily limit", async () =>
    {
        const limits = { calls_per_minute: 60, calls_per_month: 100000, messages_per_day: null, messages_per_month: 25000 };
        answerInOrder(jsonResponse(200, usageBody("day", { limits })));
        renderOverview();

        expect(await screen.findByText("40 / unlimited")).toBeInTheDocument();
    });

    it("calls the API for each new period, and not for the current one", async () =>
    {
        const api = answerInOrder(jsonResponse(200, usageBody("day")), jsonResponse(200, usageBody("month")));
        renderOverview();
        await screen.findByRole("img", { name: MESSAGES_CHART });

        await userEvent.click(within(cardOf(MESSAGES_CARD)).getByRole("button", { name: "Per day" }));
        await userEvent.click(within(cardOf(MESSAGES_CARD)).getByRole("button", { name: "Per month" }));

        await waitFor(() =>
        {
            expect(tableRows()).toHaveLength(14);
        });
        expect(within(cardOf(MESSAGES_CARD)).getByRole("button", { name: "Per month" })).toHaveAttribute("aria-pressed", "true");
        expect(requestedPeriods(api)).toEqual(["day", "month"]);
    });

    it("ignores a late answer for a period that is no longer selected", async () =>
    {
        const late = deferred<Response>();
        answerInOrder(jsonResponse(200, usageBody("day")), late.promise, jsonResponse(200, usageBody("month")));
        renderOverview();
        await screen.findByRole("img", { name: MESSAGES_CHART });

        await userEvent.click(within(cardOf(MESSAGES_CARD)).getByRole("button", { name: "Per hour" }));
        await userEvent.click(within(cardOf(MESSAGES_CARD)).getByRole("button", { name: "Per month" }));
        await waitFor(() =>
        {
            expect(tableRows()).toHaveLength(14);
        });
        late.resolve(jsonResponse(200, usageBody("hour")));
        await new Promise((resolve) => setTimeout(resolve, 20));

        expect(tableRows()).toHaveLength(14);
    });

    it("stays on the page when a call is refused, and tries again", async () =>
    {
        const assign = spyOnNavigation();
        const api = answerInOrder(
            jsonResponse(200, usageBody("day")),
            jsonResponse(429, { error: "too many calls" }),
            jsonResponse(200, usageBody("hour")),
        );
        renderOverview();
        await screen.findByRole("img", { name: MESSAGES_CHART });

        await userEvent.click(within(cardOf(MESSAGES_CARD)).getByRole("button", { name: "Per hour" }));
        expect(await within(cardOf(MESSAGES_CARD)).findByRole("alert")).toHaveTextContent("Too many requests.");
        expect(within(cardOf(CALLS_CARD)).getByRole("alert")).toHaveTextContent("Too many requests.");
        expect(screen.getByText("40 / 5,000")).toBeInTheDocument();
        await userEvent.click(within(cardOf(MESSAGES_CARD)).getByRole("button", { name: "Try again" }));

        await waitFor(() =>
        {
            expect(tableRows()).toHaveLength(74);
        });
        expect(screen.queryByRole("alert")).toBeNull();
        expect(requestedPeriods(api)).toEqual(["day", "hour", "hour"]);
        expect(assign).not.toHaveBeenCalled();
    });

    it("opens the login page when the session is refused", async () =>
    {
        const assign = spyOnNavigation();
        answerInOrder(jsonResponse(401, { error: "invalid session" }));
        renderOverview();

        await waitFor(() =>
        {
            expect(assign).toHaveBeenCalledWith("/login.html");
        });
    });

    it("says in French that there are no messages and no API calls", async () =>
    {
        answerInOrder(jsonResponse(200, usageBody("day", { usage: [] })));
        renderOverview("fr");

        expect(await screen.findByText("Aucun message pendant cette période.")).toBeInTheDocument();
        expect(screen.getByText("Aucun appel d'API pendant cette période.")).toBeInTheDocument();
    });
});

describe("The web push button", () =>
{
    const SUBSCRIPTION = { endpoint: "https://push.example/1" };
    const KEY_ROUTE = "GET /v1/vapid/public-key";
    const USAGE_ROUTE = "GET /v1/users/me/usage";

    const subscribe = vi.fn(() => Promise.resolve(SUBSCRIPTION));
    const register = vi.fn(() => Promise.resolve());
    const requestPermission = vi.fn<() => Promise<void>>();
    const shown = vi.fn();

    function stubNotification(permission: NotificationPermission, afterRequest: NotificationPermission = permission): void
    {
        class FakeNotification
        {
            static permission = permission;
            static readonly requestPermission = requestPermission;
            readonly title: string;

            constructor(title: string)
            {
                this.title = title;
                shown(title);
            }
        }
        requestPermission.mockImplementation(() =>
        {
            FakeNotification.permission = afterRequest;
            return Promise.resolve();
        });
        vi.stubGlobal("Notification", FakeNotification);
    }

    beforeEach(() =>
    {
        vi.clearAllMocks();
        Object.defineProperty(navigator, "serviceWorker", {
            configurable: true,
            value: { controller: null, register, ready: Promise.resolve({ pushManager: { subscribe } }) },
        });
    });

    afterEach(() =>
    {
        Reflect.deleteProperty(navigator, "serviceWorker");
        vi.unstubAllGlobals();
    });

    it.each([
        ["default", "Enable"],
        ["granted", "Enabled"],
        ["denied", "Blocked"],
    ] as const)("shows the permission %s as %s", async (permission, label) =>
    {
        stubNotification(permission);
        mockApi({ [USAGE_ROUTE]: jsonResponse(200, usageBody("day")) });
        renderOverview();

        expect(await screen.findByRole("button", { name: label })).toBeInTheDocument();
    });

    it("asks for the permission, then registers the browser as a device", async () =>
    {
        stubNotification("default", "granted");
        const fake = mockApi({
            [USAGE_ROUTE]: jsonResponse(200, usageBody("day")),
            [KEY_ROUTE]: jsonResponse(200, { public_key: "test-key" }),
            "PUT /v1/devices": jsonResponse(200, {}),
        });
        renderOverview();
        await userEvent.click(screen.getByRole("button", { name: "Enable" }));

        expect(await screen.findByRole("button", { name: "Enabled" })).toBeInTheDocument();
        await waitFor(() =>
        {
            expect(fake.mock.calls.some(([, init]) => init?.method === "PUT")).toBe(true);
        });
        expect(requestPermission).toHaveBeenCalledOnce();
        expect(shown).toHaveBeenCalledOnce();
        expect(register).toHaveBeenCalledWith("/sw.js");
        expect(subscribe).toHaveBeenCalledWith({ userVisibleOnly: true, applicationServerKey: "test-key" });
        const body = fake.mock.calls.find(([, init]) => init?.method === "PUT")?.[1]?.body;
        expect(JSON.parse(typeof body === "string" ? body : "")).toMatchObject({ extra: SUBSCRIPTION });
    });

    it("does not subscribe when the permission is denied", async () =>
    {
        stubNotification("default", "denied");
        mockApi({ [USAGE_ROUTE]: jsonResponse(200, usageBody("day")) });
        renderOverview();
        await userEvent.click(screen.getByRole("button", { name: "Enable" }));

        expect(await screen.findByRole("button", { name: "Blocked" })).toBeInTheDocument();
        expect(shown).not.toHaveBeenCalled();
        expect(register).not.toHaveBeenCalled();
    });

    it.each([
        [429, "Too many requests."],
        [400, "The call to the API endpoint was rejected."],
        [500, "API endpoint is not currently available."],
    ])("shows an error when the public key answers %i", async (status, message) =>
    {
        stubNotification("granted");
        mockApi({ [USAGE_ROUTE]: jsonResponse(200, usageBody("day")), [KEY_ROUTE]: jsonResponse(status, {}) });
        renderOverview();
        await userEvent.click(screen.getByRole("button", { name: "Enabled" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(message);
        expect(register).not.toHaveBeenCalled();
    });

    it("shows an error when the device cannot be registered, and removes it when the next attempt succeeds", async () =>
    {
        stubNotification("granted");
        const routes = { [USAGE_ROUTE]: jsonResponse(200, usageBody("day")), [KEY_ROUTE]: jsonResponse(200, { public_key: "test-key" }) };
        mockApi({ ...routes, "PUT /v1/devices": jsonResponse(400) });
        renderOverview();
        await userEvent.click(screen.getByRole("button", { name: "Enabled" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("The call to the API endpoint was rejected.");

        const fake = mockApi({ ...routes, "PUT /v1/devices": jsonResponse(200) });
        await userEvent.click(screen.getByRole("button", { name: "Enabled" }));
        await waitFor(() =>
        {
            expect(fake.mock.calls.some(([, init]) => init?.method === "PUT")).toBe(true);
        });
        expect(screen.queryByRole("alert")).toBeNull();
    });

    it("leaves the session when the device registration answers 401", async () =>
    {
        const navigation = spyOnNavigation();
        stubNotification("granted");
        mockApi({
            [USAGE_ROUTE]: jsonResponse(200, usageBody("day")),
            [KEY_ROUTE]: jsonResponse(200, { public_key: "test-key" }),
            "PUT /v1/devices": jsonResponse(401),
        });
        renderOverview();
        await userEvent.click(screen.getByRole("button", { name: "Enabled" }));

        await waitFor(() =>
        {
            expect(navigation).toHaveBeenCalled();
        });
    });

    it("shows an error in French when the browser refuses the subscription", async () =>
    {
        stubNotification("granted");
        subscribe.mockRejectedValueOnce(new Error("refused"));
        mockApi({ [USAGE_ROUTE]: jsonResponse(200, usageBody("day")), [KEY_ROUTE]: jsonResponse(200, { public_key: "test-key" }) });
        renderOverview("fr");
        await userEvent.click(screen.getByRole("button", { name: "Activé" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Ce navigateur n'a pas pu être abonné aux notifications.");
    });

    it("is unavailable, without a dialog, in a browser that has no notifications", async () =>
    {
        const dialog = vi.spyOn(window, "alert").mockImplementation(() => undefined);
        mockApi({ [USAGE_ROUTE]: jsonResponse(200, usageBody("day")) });
        renderOverview();

        expect(await screen.findByRole("button", { name: "Unavailable" })).toBeInTheDocument();
        expect(dialog).not.toHaveBeenCalled();
    });
});
