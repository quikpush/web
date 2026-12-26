// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useRef, useState, type ReactElement } from "react";
import { expireSession, type Session } from "../../session";
import { formatString, useLanguage, useStrings } from "../../i18n";
import { strings } from "./strings";
import { Alert, Button, Checkbox, LoadingIndicator, Modal, TextBox, TextField } from "../../components";
import { navigateToError } from "../../navigation";
import { isSuccessStatus, send } from "../../api/send";
import { failureOf, type ApiFailure, type Unauthorized } from "../../api/authApi";
import { FocusableAlert } from "../auth";
import { ExpirationField } from "./ExpirationField";
import { DEFAULT_EXPIRATION, formatDay, resolveExpiration } from "./tokenExpiration";

/** @brief The permissions of a token and their bit in `permissions`. */
const PERMISSIONS = [
    { name: "account_read", bit: 0x1 },
    { name: "account_write", bit: 0x2 },
    { name: "send_messages", bit: 0x4 },
] as const;

const TOKEN_ID = /^[0-9a-f]{64}$/;
/** The last second a Date can hold. Formatting a later one throws. */
const MAX_SECONDS = 8.64e12;
const TOKEN_SECRET = /^qkp_[A-Za-z0-9]{43}$/;

/** @brief An access token as the API lists it. Times are in seconds since 1970-01-01 UTC. */
export interface Token
{
    /** @brief SHA-256 of the token, in lowercase hex. */
    readonly id: string;
    readonly name: string;
    readonly description?: string | undefined;
    readonly created_at: number;
    /** @brief Absent when the token never expires. */
    readonly expires_at?: number | undefined;
    /** @brief Absent when the token was never used. */
    readonly last_used?: number | undefined;
    readonly permissions: number;
}

/** @brief Result of getTokens. `unauthorized` means the session is no longer valid. */
export type GetTokensResult = { readonly kind: "success"; readonly tokens: readonly Token[] } | Unauthorized | ApiFailure;

function isTime(value: unknown): value is number
{
    return typeof value === "number" && Number.isSafeInteger(value) && Math.abs(value) <= MAX_SECONDS;
}

function isToken(value: unknown): value is Token
{
    if (typeof value !== "object" || value === null)
    {
        return false;
    }
    const token = value as Record<string, unknown>;
    return typeof token.id === "string" && TOKEN_ID.test(token.id)
        && typeof token.name === "string"
        && (token.description === undefined || typeof token.description === "string")
        && isTime(token.created_at)
        && (token.expires_at === undefined || isTime(token.expires_at))
        && (token.last_used === undefined || isTime(token.last_used))
        && Number.isSafeInteger(token.permissions);
}

function tokensOf(body: unknown): readonly Token[] | null
{
    if (typeof body !== "object" || body === null || !("tokens" in body) || !Array.isArray(body.tokens))
    {
        return null;
    }
    const tokens: readonly unknown[] = body.tokens;
    return tokens.every(isToken) ? tokens : null;
}

/**
 * @brief Fetches the registered tokens for the associated account.
 * @param token The session token.
 */
export async function getTokens(token: string): Promise<GetTokensResult>
{
    const raw = await send("GET", "/v1/auth/tokens", { token });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (isSuccessStatus(raw.status))
    {
        const tokens = tokensOf(raw.body);
        return tokens === null ? { kind: "unexpected" } : { kind: "success", tokens };
    }
    if (raw.status === 401 || raw.status === 403)
    {
        return { kind: "unauthorized" };
    }
    return failureOf(raw);
}

/** @brief What createToken sends. */
export interface NewToken
{
    readonly name: string;
    readonly permissions: number;
    readonly description?: string | undefined;
    /** @brief In seconds since 1970-01-01 UTC. Absent when the token never expires. */
    readonly expires_at?: number | undefined;
}

/** @brief Result of createToken. `secret` is the token itself, which the API returns only this once. */
export type CreateTokenResult = { readonly kind: "success"; readonly id: string; readonly secret: string } | Unauthorized | ApiFailure;

/** @brief Result of deleteToken. `unauthorized` means the session is no longer valid. */
export type DeleteTokenResult = { readonly kind: "success" } | Unauthorized | ApiFailure;

/**
 * @brief Creates an access token.
 * @param token The session token.
 * @param newToken The token to create.
 */
export async function createToken(token: string, newToken: NewToken): Promise<CreateTokenResult>
{
    const raw = await send("POST", "/v1/auth/tokens", { token, body: newToken });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (isSuccessStatus(raw.status))
    {
        if (typeof raw.body !== "object" || raw.body === null)
        {
            return { kind: "unexpected" };
        }
        const { id, token: secret } = raw.body as Record<string, unknown>;
        if (typeof id !== "string" || !TOKEN_ID.test(id) || typeof secret !== "string" || !TOKEN_SECRET.test(secret))
        {
            return { kind: "unexpected" };
        }
        return { kind: "success", id, secret };
    }
    if (raw.status === 401 || raw.status === 403)
    {
        return { kind: "unauthorized" };
    }
    return failureOf(raw);
}

/**
 * @brief Deletes an access token. It stops working at once.
 * @param token The session token.
 * @param tokenHash The id of the token to delete.
 */
export async function deleteToken(token: string, tokenHash: string): Promise<DeleteTokenResult>
{
    const raw = await send("DELETE", `/v1/auth/tokens/${tokenHash}`, { token });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (isSuccessStatus(raw.status))
    {
        return { kind: "success" };
    }
    if (raw.status === 401 || raw.status === 403)
    {
        return { kind: "unauthorized" };
    }
    return failureOf(raw);
}

/** Shows a new token until it is dismissed. Not a modal, so a stray click cannot lose the token. */
function CreatedToken({ name, secret, onDismiss }: { readonly name: string; readonly secret: string; readonly onDismiss: () => void }): ReactElement
{
    const text = useStrings(strings).api.created;
    const [copyLabel, setCopyLabel] = useState<"copy" | "copied" | "copyFailed">("copy");

    async function copy(): Promise<void>
    {
        try
        {
            await navigator.clipboard.writeText(secret);
            setCopyLabel("copied");
        }
        catch
        {
            setCopyLabel("copyFailed");
        }
    }

    return (
        <Alert variant="success" title={formatString(text.title, { name })} className="mb-6">
            <p>{text.warning}</p>
            <code className="mt-3 block rounded-control border border-line bg-surface p-3 font-mono break-all text-ink select-all">{secret}</code>
            <div className="mt-3 flex flex-wrap gap-3">
                <Button
                    size="sm"
                    onClick={() =>
                    {
                        void copy();
                    }}
                >
                    {text[copyLabel]}
                </Button>
                <Button variant="secondary" size="sm" onClick={onDismiss}>{text.dismiss}</Button>
            </div>
        </Alert>
    );
}

/** The line under a token: when it was last used and when it expires. */
function TokenDates({ token }: { readonly token: Token }): ReactElement
{
    const text = useStrings(strings).api.dates;
    const { language } = useLanguage();

    function fill(template: string, seconds: number): string
    {
        return formatString(template, { date: formatDay(new Date(seconds * 1000), language) });
    }

    const used = token.last_used === undefined ? text.neverUsed : fill(text.lastUsed, token.last_used);
    let expiry: string = text.neverExpires;
    if (token.expires_at !== undefined)
    {
        const expired = token.expires_at * 1000 <= new Date().getTime();
        expiry = fill(expired ? text.expired : text.expires, token.expires_at);
    }
    return <p className="text-sm text-ink-muted">{used} • {expiry}</p>;
}

/** `added` holds the tokens created since the list was fetched. */
function AccessTokens({ session, added }: { readonly session: Session; readonly added: readonly Token[] }): ReactElement
{
    const text = useStrings(strings);
    const [tokens, setTokens] = useState<readonly Token[] | null>(null);
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [pendingIdDelete, setPendingIdDelete] = useState("");
    const [deletedIds, setDeletedIds] = useState<readonly string[]>([]);
    const [error, setError] = useState<{ readonly message: string } | null>(null);
    const alertRef = useRef<HTMLDivElement>(null);

    useEffect(() =>
    {
        if (error !== null)
        {
            alertRef.current?.focus();
        }
    }, [error]);

    useEffect(() =>
    {
        let cancelled = false;
        void getTokens(session.token).then((result) =>
        {
            if (cancelled)
            {
                return;
            }
            switch (result.kind)
            {
                case "success":
                    setTokens(result.tokens);
                    break;
                case "unauthorized":
                    expireSession();
                    break;
                case "unavailable":
                    navigateToError("unavailable", "dashboard");
                    break;
                case "rejected":
                case "unexpected":
                    navigateToError("unexpected", "dashboard");
                    break;
            }
        });
        return () =>
        {
            cancelled = true;
        };
    }, [session.token]);

    if(tokens === null)
    {
        return (
            <LoadingIndicator />
        );
    }

    const listed = [...tokens, ...added.filter((token) => !tokens.some((other) => other.id === token.id))]
        .filter((token) => !deletedIds.includes(token.id))
        .sort((a, b) => a.name.localeCompare(b.name));
    if (listed.length === 0)
    {
        return (
            <div>
                <p className="italic">{text.api.noTokens}</p>
            </div>
        );
    }

    async function handleDeleteToken(): Promise<void>
    {
        if(pendingIdDelete.length === 0)
        {
            return;
        }

        setBusy(true);
        setError(null);
        const result = await deleteToken(session.token, pendingIdDelete);
        switch (result.kind)
        {
            case "success":
                break;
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
                // A 404 means the token is already gone, for example deleted in another tab.
                if (result.status !== 404)
                {
                    setError({ message: text.api.deleteRejected });
                    // Shows the error even if the dialog was closed in the meantime.
                    setOpen(true);
                    setBusy(false);
                    return;
                }
                break;
        }

        setDeletedIds((prev) => [...prev, pendingIdDelete]);
        setBusy(false);
        setOpen(false);
        setPendingIdDelete("");
    }

    function onDisplayDeleteModal(id: string): void
    {
        setPendingIdDelete(id);
        setError(null);
        setOpen(true);
    }

    return (
        <div>
            <Modal
                open={open}
                onClose={() =>
                {
                    setOpen(false);
                }}
                title={text.api.deleteModalTitle}
                description={text.api.deleteModalDescription}
                footer={
                    <Button
                        variant="danger"
                        disabled={busy}
                        aria-busy={busy}
                        onClick={() =>
                        {
                            void handleDeleteToken();
                        }}
                    >
                        {text.api.deleteModalConfirm}
                    </Button>
                }
            >
                {error !== null && <FocusableAlert ref={alertRef}>{error.message}</FocusableAlert>}
            </Modal>
            <ul className="divide-y divide-line rounded-control border border-line">
                {listed.map((token) => (
                    <li key={token.id} className="flex items-center justify-between gap-4 p-4">
                        <div>
                            <h2 className="font-semibold">{token.name}</h2>
                            <TokenDates token={token} />
                        </div>
                        <Button
                            variant="danger"
                            disabled={busy}
                            onClick={() =>
                            {
                                onDisplayDeleteModal(token.id);
                            }}
                        >
                            {text.api.deleteButton}
                        </Button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export function ListApiKeysSection({ session }: { readonly session: Session }): ReactElement
{
    const text = useStrings(strings);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [tokenName, setTokenName] = useState("");
    const [tokenDescription, setTokenDescription] = useState("");
    const [permissions, setPermissions] = useState(0);
    const [expiration, setExpiration] = useState(DEFAULT_EXPIRATION);
    const [error, setError] = useState<{ readonly message: string } | null>(null);
    const [created, setCreated] = useState<{ readonly name: string; readonly secret: string } | null>(null);
    const [added, setAdded] = useState<readonly Token[]>([]);
    const submitting = useRef(false);
    const alertRef = useRef<HTMLDivElement>(null);
    const canCreate = tokenName.length > 0
        && permissions !== 0
        && resolveExpiration(expiration, new Date()).kind !== "unresolved";

    useEffect(() =>
    {
        if (error !== null)
        {
            alertRef.current?.focus();
        }
    }, [error]);

    async function handleCreate(): Promise<void>
    {
        const now = new Date();
        const expiry = resolveExpiration(expiration, now);
        if (submitting.current || expiry.kind === "unresolved")
        {
            return;
        }
        submitting.current = true;
        setBusy(true);
        setError(null);
        const newToken: NewToken = {
            name: tokenName,
            permissions,
            description: tokenDescription === "" ? undefined : tokenDescription,
            expires_at: expiry.kind === "date" ? Math.floor(expiry.date.getTime() / 1000) : undefined,
        };
        const result = await createToken(session.token, newToken);
        switch (result.kind)
        {
            case "success":
                // Added here instead of fetching the list again: a failed fetch would leave the page and lose the token.
                setAdded((prev) => [...prev, { ...newToken, id: result.id, created_at: Math.floor(now.getTime() / 1000) }]);
                setCreated({ name: tokenName, secret: result.secret });
                setDialogOpen(false);
                setTokenName("");
                setTokenDescription("");
                setPermissions(0);
                setExpiration(DEFAULT_EXPIRATION);
                break;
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
                setError({ message: result.status === 409 ? text.api.create.conflict : text.api.create.rejected });
                break;
        }
        submitting.current = false;
        setBusy(false);
    }

    function onOpenCreateNewTokenDialog(): void
    {
        setError(null);
        setDialogOpen(true);
    }

    return (
        <section aria-labelledby="account-heading" className="rounded-card border border-line bg-surface p-6">
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-3xl font-semibold tracking-tight">{text.api.heading}</h1>
                <Button
                    variant="secondary"
                    onClick={() =>
                    {
                        onOpenCreateNewTokenDialog();
                    }}
                >
                    {text.api.createButton}
                </Button>
            </div>
            <div className="w-full">
                <hr className="border-t border-gray-500 my-6" />
            </div>

            {text.api.description}
            <br/>
            <br/>

            <Modal
                open={dialogOpen}
                onClose={() =>
                {
                    setDialogOpen(false);
                }}
                title={text.api.create.header}
                description={text.api.create.prompt}
                footer={
                    <Button
                        disabled={busy || !canCreate}
                        aria-busy={busy}
                        onClick={() =>
                        {
                            void handleCreate();
                        }}
                    >
                        {busy ? text.api.create.creating : text.api.create.create}
                    </Button>
                }
            >
                {error !== null && <FocusableAlert ref={alertRef}>{error.message}</FocusableAlert>}
                <TextField
                    label={text.api.create.name}
                    name="tokenName"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={tokenName}
                    disabled={busy}
                    onChange={(event) =>
                    {
                        setTokenName(event.target.value);
                    }}
                />
                <br/>
                <TextBox
                    label={text.api.create.description}
                    name="tokenDescription"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={tokenDescription}
                    disabled={busy}
                    onChange={(event) =>
                    {
                        setTokenDescription(event.target.value);
                    }}
                />
                <br/>
                <ExpirationField value={expiration} onChange={setExpiration} disabled={busy} />
                <br/>
                <h1 className="text-large font-semibold tracking-tight">{text.api.create.permissionsHeader}</h1>
                <br/>
                <div className="space-y-4">
                    {PERMISSIONS.map(({ name, bit }) => (
                        <Checkbox
                            key={name}
                            label={text.api.create.permissions[name]}
                            checked={(permissions & bit) !== 0}
                            disabled={busy}
                            onChange={() =>
                            {
                                setPermissions((prev) => prev ^ bit);
                            }}
                        />
                    ))}
                </div>
            </Modal>

            {
                created !== null && (
                    <CreatedToken
                        key={created.secret}
                        name={created.name}
                        secret={created.secret}
                        onDismiss={() =>
                        {
                            setCreated(null);
                        }}
                    />
                )
            }

            <AccessTokens session={session} added={added} />
        </section>
    );
}
