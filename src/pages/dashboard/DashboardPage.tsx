// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useRef, useState, type ReactElement } from "react";
import { validate } from "../../api";
import { Button, Container, Layout, LoadingIndicator, TextField } from "../../components";
import { useStrings } from "../../i18n";
import { navigateTo, navigateToError, PAGE_PATHS } from "../../navigation";
import { expireSession, signOut, useSession, type Session } from "../../session";
import { DeleteAccountSection } from "./DeleteAccountSection";
import { strings } from "./strings";
import { isSuccessStatus, send } from "../../api/send";
import toast, { Toaster } from "react-hot-toast";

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
            <div>
                <Toaster position="bottom-right" reverseOrder={false}/>
            </div>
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
    const [typed, setTyped] = useState("");
    const [loggingOut, setLoggingOut] = useState(false);
    const [busy, setBusy] = useState(false);
    const submitting = useRef(false);

    const handleSubmit = async (): Promise<void> =>
    {
        if (submitting.current)
        {
            return;
        }
        submitting.current = true;
        setBusy(true);

        const wait = true;
        const title: string = text.sendMessage.message.title;
        const message: string = typed;
        const timestamp: string = Date.now().toString();
        const result = await send("POST", `/v1/users/${session.userId}/messages`, { token: session.token, body: { data: { title, message, timestamp }, wait } });

        switch(result.kind)
        {
            case "response":
                if (isSuccessStatus(result.status))
                {
                    setTyped("");
                    toast(text.sendMessage.success,
                        {
                            icon: "✅",
                            style: {
                                background: "#333",
                                color: "#fff",
                            },
                        },
                    );
                }
                else
                {
                    toast(text.sendMessage.error,
                        {
                            icon: "❌",
                            style: {
                                background: "#333",
                                color: "#fff",
                            },
                        },
                    );
                }
                break;
            case "unavailable":
                toast(text.sendMessage.error,
                    {
                        icon: "❌",
                        style: {
                            background: "#333",
                            color: "#fff",
                        },
                    },
                );
                break;
        }

        setBusy(false);
        submitting.current = false;
    };

    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-semibold tracking-tight">{text.heading}</h1>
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
            <section aria-labelledby="message-heading" className="rounded-card border border-line bg-surface p-6">
                <h2 id="message-heading" className="text-lg font-semibold tracking-tight">{text.sendMessage.heading}</h2>
                <br/>

                <form
                    noValidate
                    className="space-y-4"
                    onSubmit={(event) =>
                    {
                        event.preventDefault();
                        void handleSubmit();
                    }}
                >
                    <TextField
                        label={text.sendMessage.prompt}
                        name="messageToSend"
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={typed}
                        disabled={busy}
                        onChange={(event) =>
                        {
                            setTyped(event.target.value);
                        }}
                    />
                    <Button type="submit"disabled={busy} aria-busy={busy}>
                        {busy ? text.sendMessage.submitting : text.sendMessage.submit}
                    </Button>
                </form>
            </section>
            <DeleteAccountSection session={session} />
        </div>
    );
}
