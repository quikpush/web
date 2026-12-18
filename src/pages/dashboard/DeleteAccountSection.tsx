// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useRef, useState, type SyntheticEvent, type ReactElement } from "react";
import { deleteAccount } from "../../api";
import { Button, TextField } from "../../components";
import { formatString, useStrings } from "../../i18n";
import { navigateToError } from "../../navigation";
import { expireSession, finishAccountDeletion, type Session } from "../../session";
import { FocusableAlert } from "../auth";
import { strings } from "./strings";

/** @brief Props of DeleteAccountSection. */
export interface DeleteAccountSectionProps
{
    readonly session: Session;
}

/**
 * @brief The danger zone: a real form that deletes the account once the username is typed exactly.
 */
export function DeleteAccountSection({ session }: DeleteAccountSectionProps): ReactElement
{
    const text = useStrings(strings);
    const [typed, setTyped] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<{ readonly message: string } | null>(null);
    const submitting = useRef(false);
    const alertRef = useRef<HTMLDivElement>(null);

    useEffect(() =>
    {
        if (error !== null)
        {
            alertRef.current?.focus();
        }
    }, [error]);

    const matches = typed === session.username;

    const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> =>
    {
        event.preventDefault();
        if (!matches || submitting.current)
        {
            return;
        }
        submitting.current = true;
        setBusy(true);
        setError(null);
        const result = await deleteAccount(session.token);
        switch (result.kind)
        {
            case "success":
                finishAccountDeletion();
                return;
            case "unauthorized":
                expireSession();
                return;
            case "unavailable":
                navigateToError("unavailable", "dashboard");
                return;
            case "unexpected":
                navigateToError("unexpected", "dashboard");
                return;
            case "rejected":
                setError({ message: text.danger.rejected });
                break;
        }
        submitting.current = false;
        setBusy(false);
    };

    return (
        <section aria-labelledby="danger-heading" className="rounded-card border border-danger-ink/30 bg-surface p-6">
            <h2 id="danger-heading" className="text-lg font-semibold text-danger-ink">{text.danger.heading}</h2>
            <p className="mt-2 text-sm text-ink-muted">{text.danger.warning}</p>
            <div className="mt-4">
                {error !== null && <FocusableAlert ref={alertRef}>{error.message}</FocusableAlert>}
            </div>
            <form
                noValidate
                className="space-y-4"
                onSubmit={(event) =>
                {
                    void handleSubmit(event);
                }}
            >
                <TextField
                    label={formatString(text.danger.confirmLabel, { username: session.username })}
                    name="confirmUsername"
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
                <Button type="submit" variant="danger" disabled={!matches || busy} aria-busy={busy}>
                    {busy ? text.danger.submitting : text.danger.submit}
                </Button>
            </form>
        </section>
    );
}
