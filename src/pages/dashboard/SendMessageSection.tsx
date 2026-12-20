// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { strings } from "./strings";
import { isSuccessStatus, send } from "../../api/send";
import toast from "react-hot-toast";
import { type Session } from "../../session";
import { type ReactElement, useRef, useState } from "react";
import { useStrings } from "../../i18n";
import { Button, TextField } from "../../components";

export function SendMessageSection({ session }: { readonly session: Session }): ReactElement
{
    const text = useStrings(strings);
    const [typed, setTyped] = useState("");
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
    );
}
