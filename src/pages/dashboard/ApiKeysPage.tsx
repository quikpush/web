// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState, type ReactElement } from "react";
import { expireSession, type Session } from "../../session";
import { useStrings } from "../../i18n";
import { strings } from "./strings";
import { Button, Checkbox, LoadingIndicator, Modal, TextBox, TextField } from "../../components";
import { navigateToError } from "../../navigation";
import { isSuccessStatus, send } from "../../api/send";
import { failureOf, type ApiFailure, type Unauthorized } from "../../api/authApi";
import { ExpirationField } from "./ExpirationField";
import { DEFAULT_EXPIRATION, resolveExpiration } from "./tokenExpiration";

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

function isToken(value: unknown): value is Token
{
    if (typeof value !== "object" || value === null)
    {
        return false;
    }
    const token = value as Record<string, unknown>;
    return typeof token.id === "string" && /^[0-9a-f]{64}$/.test(token.id)
        && typeof token.name === "string"
        && (token.description === undefined || typeof token.description === "string")
        && Number.isSafeInteger(token.created_at)
        && (token.expires_at === undefined || Number.isSafeInteger(token.expires_at))
        && (token.last_used === undefined || Number.isSafeInteger(token.last_used))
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

function AccessTokens({ session }: { readonly session: Session }): ReactElement
{
    const text = useStrings(strings);
    const [tokens, setTokens] = useState<readonly Token[] | null>(null);
    const [open, setOpen] = useState(false);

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
    else if(tokens.length === 0)
    {
        return (
            <div>
                <p className="italic">{text.api.noTokens}</p>
            </div>
        );
    }

    function handleDeleteToken(): void
    {
        console.log("Delete token");
        setOpen(false);
    }

    function onDisplayDeleteModal(): void
    {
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
                        onClick={handleDeleteToken}>
                        {text.api.deleteModalConfirm}
                    </Button>
                }
            />
            <ul className="divide-y divide-line rounded-control border border-line">
                {tokens.map((device) => (
                    <li className="flex items-center justify-between gap-4 p-4">
                        <div>
                            <h2 className="font-semibold">{device.name}</h2>
                            <p className="text-sm text-ink-muted">Never used • Expires on Thu, Dec 31 2026</p>
                        </div>
                        <Button variant="danger" onClick={onDisplayDeleteModal}>Delete</Button>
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
    const [permissionValues, setPermissionValues] = useState<Set<string>>(() => new Set());
    const [expiration, setExpiration] = useState(DEFAULT_EXPIRATION);
    const canCreate = tokenName.length > 0
        && permissionValues.size > 0
        && resolveExpiration(expiration, new Date()).kind !== "unresolved";

    function handleCreate(): void
    {
        setBusy(true);
        setDialogOpen(false);
    }

    function onOpenCreateNewTokenDialog(): void
    {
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
                footer={<Button onClick={handleCreate} disabled={busy || !canCreate}>{text.api.create.create}</Button>}
            >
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
                <Checkbox
                    label={text.api.create.permissions.account_read}
                    checked={permissionValues.has("permission_account_read")}
                    onChange={() =>
                    {
                        setPermissionValues((prev) =>
                        {
                            const next = new Set(prev);
                            if(prev.has("permission_account_read"))
                            {
                                next.delete("permission_account_read");
                            }
                            else
                            {
                                next.add("permission_account_read");
                            }
                            return next;
                        });
                    }} />
                <br/>
                <Checkbox
                    label={text.api.create.permissions.account_write}
                    checked={permissionValues.has("permission_account_write")}
                    onChange={() =>
                    {
                        setPermissionValues((prev) =>
                        {
                            const next = new Set(prev);
                            if(prev.has("permission_account_write"))
                            {
                                next.delete("permission_account_write");
                            }
                            else
                            {
                                next.add("permission_account_write");
                            }
                            return next;
                        });
                    }} />
                <br/>
                <Checkbox
                    label={text.api.create.permissions.send_messages}
                    checked={permissionValues.has("permission_send_messages")}
                    onChange={() =>
                    {
                        setPermissionValues((prev) =>
                        {
                            const next = new Set(prev);
                            if(prev.has("permission_send_messages"))
                            {
                                next.delete("permission_send_messages");
                            }
                            else
                            {
                                next.add("permission_send_messages");
                            }
                            return next;
                        });
                    }} />
            </Modal>

            <AccessTokens session={session}/>
        </section>
    );
}
