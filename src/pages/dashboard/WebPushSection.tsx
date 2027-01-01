// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useReducer, useRef, useState, type ReactElement } from "react";
import { type ApiFailure } from "../../api/authApi";
import { Alert, Button, type ButtonVariant } from "../../components";
import { useStrings } from "../../i18n";
import { expireSession, type Session } from "../../session";
import { strings } from "./strings";
import { getVapidPublicKey } from "./vapidPublicKey";
import { dropPushSubscription, registerBrowser, unregisterBrowser, type WebPushResult } from "./webPush";
import { clearAllSubscribed, clearSubscribed, isRefreshDue, isSubscribed, saveSubscribed } from "./webPushState";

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

interface ButtonLook
{
    readonly label: string;
    readonly variant: ButtonVariant;
    readonly hint?: string;
}

function isPermissionGranted(): boolean
{
    return "Notification" in window && Notification.permission === "granted";
}

/** The label and the look of the button for the current notification permission and subscription. */
function buttonFor(text: OverviewStrings, subscribed: boolean): ButtonLook
{
    if (!("Notification" in window))
    {
        return { label: text.webPushUnavailable, variant: "ghost" };
    }

    switch (Notification.permission)
    {
        case "granted":
            return subscribed
                ? { label: text.webPushSubscribed, variant: "danger", hint: text.webPushUnsubscribeHint }
                : { label: text.webPushSubscribe, variant: "primary" };
        case "denied":
            return { label: text.webPushBlocked, variant: "ghost" };
        case "default":
            return { label: text.webPushEnable, variant: "primary" };
    }
}

/** Subscribes the browser and registers it as a device of the account. */
async function subscribe({ token, userId }: Session): Promise<WebPushResult>
{
    const key = await getVapidPublicKey();
    if (key.kind !== "success")
    {
        return key;
    }
    const result = await registerBrowser(token, key.vapidPublicKey.public_key);
    if (result.kind === "success")
    {
        saveSubscribed(userId);
    }
    return result;
}

/** Removes the browser from the devices of the account. Other accounts used in this browser stay subscribed. */
async function unsubscribe({ token, userId }: Session): Promise<WebPushResult>
{
    const result = await unregisterBrowser(token);
    if (result.kind === "success" && clearSubscribed(userId))
    {
        await dropPushSubscription();
    }
    return result;
}

type AttemptResult = WebPushResult | WebPushFailure;

/** Runs subscribe or unsubscribe. Never rejects: a refusal of the browser is a `browser` failure. */
async function attempt(action: (session: Session) => Promise<WebPushResult>, session: Session): Promise<AttemptResult>
{
    try
    {
        return await action(session);
    }
    catch
    {
        return { kind: "browser" };
    }
}

/**
 * @brief A card with the button that subscribes this browser to notifications, or unsubscribes it.
 * When it is first shown, it registers a subscribed browser again if the last time was an hour ago or more.
 */
export function WebPushSection({ session }: { readonly session: Session }): ReactElement
{
    const text = useStrings(strings).overview;
    const [failure, setFailure] = useState<WebPushFailure | null>(null);
    const [subscribed, setSubscribed] = useState(() => isPermissionGranted() && isSubscribed(session.userId));
    // Starts busy when the effect below registers the browser again, so that a click cannot race with it.
    const [busy, setBusy] = useState(() => isPermissionGranted() && isRefreshDue(session.userId));
    const opened = useRef(false);
    // The permission belongs to the browser and is read at each render, so a change only needs a new render.
    const [, refresh] = useReducer((count: number) => count + 1, 0);
    const button = buttonFor(text, subscribed);

    function show(result: AttemptResult, subscribedAfter: boolean): void
    {
        switch (result.kind)
        {
            case "success":
                setSubscribed(subscribedAfter);
                break;
            case "unauthorized":
                expireSession();
                break;
            case "unavailable":
            case "rejected":
            case "unexpected":
            case "browser":
                setFailure(result);
                break;
        }
    }

    useEffect(() =>
    {
        // Once per page, also when StrictMode runs the effect twice.
        if (opened.current)
        {
            return;
        }
        opened.current = true;

        if (!isPermissionGranted())
        {
            // Browsers drop the push subscription with the permission.
            clearAllSubscribed();
        }
        else if (isRefreshDue(session.userId))
        {
            void attempt(subscribe, session).then((result) =>
            {
                show(result, true);
                setBusy(false);
            });
        }
    });

    async function handleClick(): Promise<void>
    {
        setFailure(null);
        setBusy(true);
        if (subscribed && isPermissionGranted())
        {
            show(await attempt(unsubscribe, session), false);
        }
        else
        {
            if ("Notification" in window && Notification.permission === "default")
            {
                await Notification.requestPermission();
            }
            refresh();
            if (isPermissionGranted())
            {
                show(await attempt(subscribe, session), true);
            }
        }
        setBusy(false);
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
                        title={button.hint}
                        disabled={busy}
                        onClick={() =>
                        {
                            void handleClick();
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
