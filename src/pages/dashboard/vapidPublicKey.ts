// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ApiFailure, Unauthorized } from "../../api";
import { failureOf } from "../../api/authApi";
import { isSuccessStatus, send } from "../../api/send";

interface VapidPublicKey
{
    public_key: string;
}

/** @brief Result of getUsage. `unauthorized` means the session is no longer valid. */
export type VapidPublicKeyResult = { readonly kind: "success"; readonly vapidPublicKey: VapidPublicKey } | Unauthorized | ApiFailure;

function isVapidPublicKey(value: unknown): value is VapidPublicKey
{
    if (typeof value !== "object" || value === null)
    {
        return false;
    }

    const keyPairs = value as Record<string, unknown>;
    return typeof keyPairs.public_key === "string";
}

function vapidPublicKeyOf(body: unknown): VapidPublicKey | null
{
    if (typeof body !== "object" || body === null)
    {
        return null;
    }

    const vapidPublicKey: unknown = body;
    if(!isVapidPublicKey(vapidPublicKey))
    {
        return null;
    }

    return vapidPublicKey;
}

export async function getVapidPublicKey(): Promise<VapidPublicKeyResult>
{
    const raw = await send("GET", "/v1/vapid/public-key", {});
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (isSuccessStatus(raw.status))
    {
        const vapidPublicKey = vapidPublicKeyOf(raw.body);
        return vapidPublicKey === null ? { kind: "unexpected" } : { kind: "success", vapidPublicKey };
    }
    if (raw.status === 401 || raw.status === 403)
    {
        return { kind: "unauthorized" };
    }
    return failureOf(raw);
}
