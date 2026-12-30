// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type KeyboardEvent, useEffect, useRef, useState, type ReactElement } from "react";
import { validate } from "../../api";
import { Button, Container, Layout, LoadingIndicator } from "../../components";
import { useStrings } from "../../i18n";
import { navigateTo, navigateToError, PAGE_PATHS } from "../../navigation";
import { expireSession, signOut, useSession, type Session } from "../../session";
import { DeleteAccountSection } from "./DeleteAccountSection";
import { ListDevicesSection } from "./ListDevices";
import { SendMessageSection } from "./SendMessageSection";
import { strings } from "./strings";
import { Toaster } from "./Toaster";
import { DASHBOARD_TABS, useDashboardTab } from "./dashboardTabs";
import { ListApiKeysSection } from "./ApiKeysPage";
import { OverviewSection } from "./OverviewSection";

/**
 * @brief The Dashboard page. Nothing about the account is shown until the API has confirmed the session.
 */
export function DashboardPage(): ReactElement
{
    const text = useStrings(strings);
    const session = useSession();
    const [confirmed, setConfirmed] = useState(false);

    useEffect(() =>
    {
        if (session === null)
        {
            navigateTo(PAGE_PATHS.login);
            return undefined;
        }
        let cancelled = false;
        void validate(session.token).then((result) =>
        {
            if (cancelled)
            {
                return;
            }
            switch (result.kind)
            {
                case "valid":
                    setConfirmed(true);
                    break;
                case "invalid":
                    expireSession();
                    break;
                case "unavailable":
                    navigateToError("unavailable", "dashboard");
                    break;
                case "unexpected":
                    navigateToError("unexpected", "dashboard");
                    break;
            }
        });
        return () =>
        {
            cancelled = true;
        };
    }, [session]);

    return (
        <Layout title={text.title} description={text.description}>
            <Toaster />
            <Container className="py-12">
                {session !== null && confirmed
                    ? <DashboardContent session={session} />
                    : <LoadingIndicator label={text.checking} className="justify-center py-16" />}
            </Container>
        </Layout>
    );
}

function DashboardContent({ session }: { readonly session: Session }): ReactElement
{
    const text = useStrings(strings);
    const [loggingOut, setLoggingOut] = useState(false);
    const ids = DASHBOARD_TABS;
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const [tab, select] = useDashboardTab();
    const [messagesSent, setMessagesSent] = useState(0);

    function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void
    {
        let next: number | null = null;
        switch (event.key)
        {
            case "ArrowRight":
                next = (index + 1) % ids.length;
                break;
            case "ArrowLeft":
                next = (index - 1 + ids.length) % ids.length;
                break;
            case "Home":
                next = 0;
                break;
            case "End":
                next = ids.length - 1;
                break;
        }
        if (next !== null)
        {
            event.preventDefault();
            select(ids[next] ?? tab);
            tabRefs.current[next]?.focus();
        }
    }

    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-semibold tracking-tight">{text.heading}</h1>
            <div role="tablist" aria-label={text.tabs.label} className="flex gap-1 border-b border-line">
                {ids.map((id, index) => (
                    <button
                        key={id}
                        ref={(element) =>
                        {
                            tabRefs.current[index] = element;
                        }}
                        type="button"
                        role="tab"
                        className="-mb-px border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-ink-dim transition-colors hover:text-ink sm:px-4 aria-selected:border-accent aria-selected:text-ink"
                        id={`tab-${id}`}
                        aria-selected={tab === id}
                        aria-controls={`panel-${id}`}
                        tabIndex={tab === id ? 0 : -1}
                        onClick={() =>
                        {
                            select(id);
                        }}
                        onKeyDown={(event) =>
                        {
                            handleKeyDown(event, index);
                        }}
                    >
                        {text.tabs[id]}
                    </button>
                ))}
            </div>
            <div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" hidden={tab !== "overview"} tabIndex={0}>
                <OverviewSection session={session} refreshKey={messagesSent}/>
            </div>

            <div role="tabpanel" id="panel-send" aria-labelledby="tab-send" hidden={tab !== "send"} tabIndex={1}>
                <SendMessageSection
                    session={session}
                    onSent={() =>
                    {
                        setMessagesSent((count) => count + 1);
                    }}/>
            </div>

            <div role="tabpanel" id="panel-keys" aria-labelledby="tab-keys" hidden={tab !== "keys"} tabIndex={2}>
                <ListApiKeysSection session={session} />
            </div>

            <div role="tabpanel" id="panel-devices" aria-labelledby="tab-devices" hidden={tab !== "devices"} tabIndex={3}>
                <ListDevicesSection session={session} />
            </div>

            <div role="tabpanel" id="panel-account" aria-labelledby="tab-delete" hidden={tab !== "account"} tabIndex={4}>
                <section aria-labelledby="account-heading" className="rounded-card border border-line bg-surface p-6">
                    <h2 id="account-heading" className="text-lg font-semibold">{text.account}</h2>
                    <dl className="mt-3 flex flex-wrap items-baseline gap-x-2 text-ink-muted">
                        <dt>{text.signedInAs}</dt>
                        <dd className="font-medium text-ink">{session.username}</dd>
                    </dl>
                    <Button
                        variant="secondary"
                        className="mt-5"
                        disabled={loggingOut}
                        onClick={() =>
                        {
                            setLoggingOut(true);
                            void signOut();
                        }}
                    >
                        {loggingOut ? text.loggingOut : text.logOut}
                    </Button>
                </section>
                <br/>
                <DeleteAccountSection session={session} />
            </div>
        </div>
    );
}
