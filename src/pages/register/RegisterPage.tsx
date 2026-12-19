// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useRef, useState, type SyntheticEvent, type ReactElement, type RefObject } from "react";
import { register } from "../../api";
import { Button, Layout, LoadingIndicator, TextField } from "../../components";
import { useStrings } from "../../i18n";
import { navigateToError, PAGE_PATHS } from "../../navigation";
import { finishRegistration } from "../../session";
import { AuthShell, FocusableAlert, useRedirectIfSignedIn } from "../auth";
import { strings } from "./strings";
import { REGISTER_FIELD_ORDER, validateRegistration, type RegisterField, type RegisterProblems } from "./validation";

/** @brief Where to move focus after the next render. A new object each time, so the same target can be asked again. */
interface FocusRequest
{
    readonly target: RegisterField | "alert";
}

/**
 * @brief The Register page. A signed-in visitor is sent to the dashboard without the form being shown.
 */
export function RegisterPage(): ReactElement
{
    const text = useStrings(strings);
    const signedIn = useRedirectIfSignedIn();
    return (
        <Layout title={text.title} description={text.description}>
            {signedIn
                ? <div className="mx-auto flex max-w-md justify-center py-24"><LoadingIndicator /></div>
                : <RegisterContent />}
        </Layout>
    );
}

function RegisterContent(): ReactElement
{
    const text = useStrings(strings);

    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<RegisterProblems>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);

    const submitting = useRef(false);
    const usernameRef = useRef<HTMLInputElement>(null);
    const emailRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);
    const confirmRef = useRef<HTMLInputElement>(null);
    const alertRef = useRef<HTMLDivElement>(null);

    useEffect(() =>
    {
        if (focusRequest === null)
        {
            return;
        }
        const targets: Record<FocusRequest["target"], RefObject<HTMLElement | null>> = {
            username: usernameRef,
            email: emailRef,
            password: passwordRef,
            confirmPassword: confirmRef,
            alert: alertRef,
        };
        targets[focusRequest.target].current?.focus();
    }, [focusRequest]);

    const messageFor = (field: RegisterField): string | undefined =>
    {
        const required: Readonly<Record<RegisterField, string>> = {
            username: text.errors.usernameRequired,
            email: text.errors.emailRequired,
            password: text.errors.passwordRequired,
            confirmPassword: text.errors.confirmRequired,
        };
        switch (problems[field])
        {
            case undefined:
                return undefined;
            case "required":
                return required[field];
            case "emailInvalid":
                return text.errors.emailInvalid;
            case "passwordTooShort":
                return text.errors.passwordTooShort;
            case "passwordMismatch":
                return text.errors.passwordMismatch;
        }
    };

    const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> =>
    {
        event.preventDefault();
        if (submitting.current)
        {
            return;
        }
        const name = username.trim();
        const address = email.trim();
        const found = validateRegistration({ username: name, email: address, password, confirmPassword });
        setFormError(null);
        setProblems(found);
        const firstInvalid = REGISTER_FIELD_ORDER.find((field) => found[field] !== undefined);
        if (firstInvalid !== undefined)
        {
            setFocusRequest({ target: firstInvalid });
            return;
        }

        submitting.current = true;
        setBusy(true);
        const result = await register(name, password, address);
        switch (result.kind)
        {
            case "success":
                finishRegistration(result.username);
                // The page is being left. Stay busy so the form cannot be sent twice.
                return;
            case "rejected":
                setFormError(result.reason === "" ? text.errors.rejected : result.reason);
                break;
            case "unavailable":
                navigateToError("unavailable", "register");
                return;
            case "unexpected":
                navigateToError("unexpected", "register");
                return;
        }
        setFocusRequest({ target: "alert" });
        submitting.current = false;
        setBusy(false);
    };

    return (
        <AuthShell headline={text.headline} text={text.intro} cardTitle={text.cardTitle} cardText={text.cardText}>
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
                    error={messageFor("username")}
                    disabled={busy}
                    onChange={(event) =>
                    {
                        setUsername(event.target.value);
                    }}
                />
                <TextField
                    ref={emailRef}
                    label={text.email}
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    value={email}
                    error={messageFor("email")}
                    disabled={busy}
                    onChange={(event) =>
                    {
                        setEmail(event.target.value);
                    }}
                />
                <TextField
                    ref={passwordRef}
                    label={text.password}
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    hint={text.passwordHint}
                    value={password}
                    error={messageFor("password")}
                    disabled={busy}
                    onChange={(event) =>
                    {
                        setPassword(event.target.value);
                    }}
                />
                <TextField
                    ref={confirmRef}
                    label={text.confirmPassword}
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    error={messageFor("confirmPassword")}
                    disabled={busy}
                    onChange={(event) =>
                    {
                        setConfirmPassword(event.target.value);
                    }}
                />
                <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
                    {busy ? text.submitting : text.submit}
                </Button>
            </form>
            <p className="mt-6 text-sm text-ink-dim">
                {text.privacyBefore}
                <a href={PAGE_PATHS.privacyPolicy} className="text-accent underline underline-offset-4">{text.privacyLink}</a>
                {text.privacyAfter}
                {" "}
                {text.minimumAge}
            </p>
            <p className="mt-4 text-center text-sm text-ink-muted">
                {text.haveAccount}{" "}
                <a href={PAGE_PATHS.login} className="font-medium text-accent underline-offset-4 hover:underline">{text.signIn}</a>
            </p>
        </AuthShell>
    );
}
