// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useRef, useState, type SyntheticEvent, type ReactElement, type RefObject } from "react";
import { login } from "../../api";
import { Button, Layout, LoadingIndicator, NoticeAlert, TextField } from "../../components";
import { useStrings } from "../../i18n";
import { navigateToError, PAGE_PATHS } from "../../navigation";
import { startSession, useNotice } from "../../session";
import { AuthShell, FocusableAlert, useRedirectIfSignedIn } from "../auth";
import { strings } from "./strings";

type LoginField = "username" | "password";

type FieldErrors = Partial<Record<LoginField, string>>;

/** @brief Where to move focus after the next render. A new object each time, so the same target can be asked again. */
interface FocusRequest
{
    readonly target: LoginField | "alert";
}

/**
 * @brief The Login page. A signed-in visitor is sent to the dashboard without the form being shown.
 */
export function LoginPage(): ReactElement
{
    const text = useStrings(strings);
    const signedIn = useRedirectIfSignedIn();
    return (
        <Layout title={text.title} description={text.description}>
            {signedIn
                ? <div className="mx-auto flex max-w-md justify-center py-24"><LoadingIndicator /></div>
                : <LoginContent />}
        </Layout>
    );
}

function LoginContent(): ReactElement
{
    const text = useStrings(strings);
    const notice = useNotice();
    const prefilled = notice?.kind === "registered" ? (notice.username ?? "") : "";

    const [username, setUsername] = useState(prefilled);
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(prefilled === "" ? null : { target: "password" });

    const submitting = useRef(false);
    const usernameRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);
    const alertRef = useRef<HTMLDivElement>(null);

    useEffect(() =>
    {
        if (focusRequest === null)
        {
            return;
        }
        const targets: Record<FocusRequest["target"], RefObject<HTMLElement | null>> = {
            username: usernameRef,
            password: passwordRef,
            alert: alertRef,
        };
        targets[focusRequest.target].current?.focus();
    }, [focusRequest]);

    const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> =>
    {
        event.preventDefault();
        if (submitting.current)
        {
            return;
        }
        const name = username.trim();
        const errors: FieldErrors = {
            ...(name === "" ? { username: text.errors.usernameRequired } : {}),
            ...(password === "" ? { password: text.errors.passwordRequired } : {}),
        };
        setFormError(null);
        setFieldErrors(errors);
        if (errors.username !== undefined || errors.password !== undefined)
        {
            setFocusRequest({ target: errors.username !== undefined ? "username" : "password" });
            return;
        }

        submitting.current = true;
        setBusy(true);
        const result = await login(name, password);
        switch (result.kind)
        {
            case "success":
                if (startSession(result.username, result.sessionToken, result.identityId))
                {
                    // The page is being left. Stay busy so the form cannot be sent twice.
                    return;
                }
                setFormError(text.errors.storageBlocked);
                break;
            case "rejected":
                setFormError(result.status === 400 ? text.errors.invalidCredentials : text.errors.rejected);
                break;
            case "unavailable":
                navigateToError("unavailable", "login");
                return;
            case "unexpected":
                navigateToError("unexpected", "login");
                return;
        }
        setFocusRequest({ target: "alert" });
        submitting.current = false;
        setBusy(false);
    };

    return (
        <AuthShell headline={text.headline} text={text.intro} cardTitle={text.cardTitle} cardText={text.cardText}>
            <NoticeAlert notice={notice} className="mb-4" />
            {formError !== null && <FocusableAlert ref={alertRef}>{formError}</FocusableAlert>}
            <form
                noValidate
                className="space-y-4"
                onSubmit={(event) =>
                {
                    void handleSubmit(event);
                }}
            >
                <TextField
                    ref={usernameRef}
                    label={text.username}
                    name="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={username}
                    error={fieldErrors.username}
                    disabled={busy}
                    onChange={(event) =>
                    {
                        setUsername(event.target.value);
                    }}
                />
                <TextField
                    ref={passwordRef}
                    label={text.password}
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    error={fieldErrors.password}
                    disabled={busy}
                    onChange={(event) =>
                    {
                        setPassword(event.target.value);
                    }}
                />
                <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
                    {busy ? text.submitting : text.submit}
                </Button>
            </form>
            <p className="mt-6 text-center text-sm text-ink-muted">
                {text.noAccount}{" "}
                <a href={PAGE_PATHS.register} className="font-medium text-accent underline-offset-4 hover:underline">{text.createAccount}</a>
            </p>
        </AuthShell>
    );
}
