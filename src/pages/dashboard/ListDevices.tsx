// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useRef, useState, type ReactElement } from "react";
import { expireSession, type Session } from "../../session";
import { useLanguage, useStrings } from "../../i18n";
import { strings } from "./strings";
import { isSuccessStatus, send } from "../../api/send";
import { failureOf, type ApiFailure, type Unauthorized } from "../../api/authApi";
import { navigateToError } from "../../navigation";
import { LoadingIndicator } from "../../components";
import { DATE_LOCALES } from "./tokenExpiration";

/** The last millisecond a Date can hold. */
const MAX_MILLISECONDS = 8.64e15;

/** @brief Props of ListDevicesSection. */
export interface ListDevicesSectionProps
{
    readonly session: Session;
}

export interface Device
{
    readonly name: string;
    readonly token: string;
    /** @brief In milliseconds since 1970-01-01 UTC. */
    readonly last_seen: number;
    readonly platform: string;
}

/** @brief Result of getDevices. `unauthorized` means the session is no longer valid. */
export type GetDevicesResult = { readonly kind: "success"; readonly devices: readonly Device[] } | Unauthorized | ApiFailure;

function isDevice(value: unknown): value is Device
{
    if (typeof value !== "object" || value === null)
    {
        return false;
    }
    const device = value as Record<string, unknown>;
    return typeof device.name === "string"
        && typeof device.token === "string" && device.token !== ""
        && typeof device.last_seen === "number" && Number.isSafeInteger(device.last_seen)
        && Math.abs(device.last_seen) <= MAX_MILLISECONDS
        && typeof device.platform === "string";
}

function devicesOf(body: unknown): readonly Device[] | null
{
    if (typeof body !== "object" || body === null || !("devices" in body) || !Array.isArray(body.devices))
    {
        return null;
    }
    const devices: readonly unknown[] = body.devices;
    return devices.every(isDevice) ? devices : null;
}

async function sha256(message: string): Promise<string>
{
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(message));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * @brief Fetches the registered devices for the associated account.
 * @param token The session token.
 */
export async function getDevices(token: string): Promise<GetDevicesResult>
{
    const raw = await send("GET", "/v1/devices", { token });
    if (raw.kind === "unavailable")
    {
        return raw;
    }
    if (isSuccessStatus(raw.status))
    {
        const devices = devicesOf(raw.body);
        return devices === null ? { kind: "unexpected" } : { kind: "success", devices };
    }
    if (raw.status === 401 || raw.status === 403)
    {
        return { kind: "unauthorized" };
    }
    return failureOf(raw);
}

async function shorten(id: string) : Promise<string>
{
    const hexHash = await sha256(id);
    return hexHash.substring(0, 8);
}

export function DeviceId({ id }: { id: string }): ReactElement
{
    const text = useStrings(strings).listDevices;
    const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
    const timer = useRef<number | undefined>(undefined);

    useEffect(() => () =>
    {
        window.clearTimeout(timer.current);
    }, []);

    async function updateStatus() : Promise<void>
    {
        try
        {
            await navigator.clipboard.writeText(id);
            setStatus("copied");
        }
        catch
        {
            setStatus("failed");
        }
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() =>
        {
            setStatus("idle");
        }, 2000);
    }

    function getCopiedText(): string
    {
        if(status === "copied")
        {
            return text.copied;
        }
        else if(status === "failed")
        {
            return text.copyFailed;
        }
        else
        {
            return text.copy;
        }
    }

    const [shortHash, setShortHash] = useState("");

    useEffect(() =>
    {
        let cancelled = false;
        void shorten(id).then((hash) =>
        {
            if (!cancelled)
            {
                setShortHash(hash);
            }
        });
        return () =>
        {
            cancelled = true;
        };
    }, [id]);

    return (
        <div className="inline-flex items-center gap-2 text-sm">
            <code
                title={id}
                className="rounded bg-gray-100 px-2 py-1 font-mono text-gray-700 dark:bg-gray-800 dark:text-gray-300"
            >
                {shortHash}
            </code>
            <button
                type="button"
                onClick={() =>
                {
                    void updateStatus();
                }}
                aria-label={text.copyLabel}
                className="cursor-pointer text-blue-600 hover:underline focus-visible:outline-2 dark:text-blue-400"
            >
                <span aria-live="polite">
                    {getCopiedText()}
                </span>
            </button>
        </div>
    );
}

/**
 * @brief Lists the registered devices of the account.
 */
export function ListDevicesSection({ session }: ListDevicesSectionProps): ReactElement
{
    const text = useStrings(strings);
    const { language } = useLanguage();
    const [devices, setDevices] = useState<readonly Device[] | null>(null);

    useEffect(() =>
    {
        let cancelled = false;
        void getDevices(session.token).then((result) =>
        {
            if (cancelled)
            {
                return;
            }
            switch (result.kind)
            {
                case "success":
                    setDevices(result.devices);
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

    if (devices === null)
    {
        return <LoadingIndicator />;
    }
    if (devices.length === 0)
    {
        return <p>{text.listDevices.noDevices}</p>;
    }

    return (
        <section>
            <div className="relative overflow-x-auto rounded-card border-line bg-surface">
                <table className="w-full border-collapse text-sm text-left text-ink-muted">
                    <thead className="bg-surface-raised text-ink">
                        <tr>
                            <th scope="col" className="px-6 py-3 font-medium">{text.listDevices.deviceName}</th>
                            <th scope="col" className="px-6 py-3 font-medium">{text.listDevices.platform}</th>
                            <th scope="col" className="px-6 py-3 font-medium">{text.listDevices.hash}</th>
                            <th scope="col" className="px-6 py-3 font-medium">{text.listDevices.lastSeen}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                        {devices.map((device) => (
                            <tr key={device.token}>
                                <td scope="row" className="px-6 py-4 font-medium text-ink whitespace-nowrap">{device.name}</td>
                                <td className="px-6 py-4">{device.platform}</td>
                                <td className="px-6 py-4"><DeviceId id={device.token} /></td>
                                <td className="px-6 py-4">{new Date(device.last_seen).toLocaleString(DATE_LOCALES[language])}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
