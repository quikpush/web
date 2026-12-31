// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useReducer, useState, type ReactElement } from "react";
import { type ApiFailure } from "../../api/authApi";
import { Alert, Button, type ButtonVariant } from "../../components";
import { useStrings } from "../../i18n";
import { expireSession } from "../../session";
import { strings } from "./strings";
import { getVapidPublicKey } from "./vapidPublicKey";
import { registerBrowser, showNotification } from "./webPush";

/** Why the last attempt failed. `browser` means the browser refused, not the API. */
type WebPushFailure = ApiFailure | { readonly kind: "browser" };

type OverviewStrings = (typeof strings)["en"]["overview"];

function failureMessage(failure: WebPushFailure, text: OverviewStrings): string
{
    switch (failure.kind)
    {
        case "unavailable":
            return text.apiEndpointNotAvailable;
        case "rejected":
            return failure.status === 429 ? text.tooManyCalls : text.apiEndpointRejected;
        case "unexpected":
            return text.apiEndpointUnexpectedResponse;
        case "browser":
            return text.webPushFailed;
    }
}

/** The label and the look of the button for the current notification permission. */
function buttonFor(text: OverviewStrings): { readonly label: string; readonly variant: ButtonVariant }
{
    if (!("Notification" in window))
    {
        return { label: text.webPushUnavailable, variant: "ghost" };
    }

    switch (Notification.permission)
    {
        case "granted":
            return { label: text.webPushEnabled, variant: "ghost" };
        case "denied":
            return { label: text.webPushBlocked, variant: "ghost" };
        case "default":
            return { label: text.webPushEnable, variant: "primary" };
    }
}

/** @brief A card with the button that turns on the notifications of this browser. */
export function WebPushSection({ token }: { readonly token: string }): ReactElement
{
    const text = useStrings(strings).overview;
    const [failure, setFailure] = useState<WebPushFailure | null>(null);
    // The permission belongs to the browser and is read at each render, so a change only needs a new render.
    const [, refresh] = useReducer((count: number) => count + 1, 0);
    const button = buttonFor(text);

    async function subscribe(): Promise<void>
    {
        const key = await getVapidPublicKey();
        const result = key.kind === "success" ? await registerBrowser(token, key.vapidPublicKey.public_key) : key;
        switch (result.kind)
        {
            case "success":
                break;
            case "unauthorized":
                expireSession();
                break;
            case "unavailable":
            case "rejected":
            case "unexpected":
                setFailure(result);
                break;
        }
    }

    async function enable(): Promise<void>
    {
        setFailure(null);
        if (("Notification" in window) && Notification.permission === "default")
        {
            await Notification.requestPermission();
        }
        refresh();

        if (("Notification" in window) && Notification.permission === "granted")
        {
            try
            {
                await showNotification("Hello there");
                await subscribe();
            }
            catch
            {
                setFailure({ kind: "browser" });
            }
        }
    }

    return (
        <>
            {failure !== null && (
                <Alert variant="error">
                    <p>{failureMessage(failure, text)}</p>
                </Alert>
            )}
            <br/>
            <section aria-labelledby="register-web-push-heading" className="rounded-card border border-line bg-surface p-4">
                <div className="flex items-center justify-between gap-6">
                    <h2 id="register-web-push-heading">{text.registerWebPushHeading}</h2>
                    <Button
                        variant={button.variant}
                        className="shrink-0"
                        color="green"
                        onClick={() =>
                        {
                            void enable();
                        }}
                    >
                        {button.label}
                    </Button>
                </div>
            </section>
            <br/>
        </>
    );
}
