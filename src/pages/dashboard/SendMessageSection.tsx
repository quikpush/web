// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { strings } from "./strings";
import { isSuccessStatus, send } from "../../api/send";
import toast from "react-hot-toast/headless";
import { expireSession, type Session } from "../../session";
import { type ReactElement, useRef, useState } from "react";
import { formatString, useLanguage, useStrings } from "../../i18n";
import { Button, Checkbox, Select, TextField } from "../../components";
import { getDevices, type Device } from "./ListDevices";
import { DATE_LOCALES } from "./tokenExpiration";

/** The priorities the Android app knows, lowest first. */
const PRIORITIES = ["min", "low", "default", "high", "urgent"] as const;
type Priority = typeof PRIORITIES[number];

/** The API refuses data whose keys and values are larger than this together. */
const MAX_DATA_BYTES = 4096;
/** Long enough to read the counts. */
const SUMMARY_DURATION_MS = 8000;

const SUCCESS_ICON = "✅";
const ERROR_ICON = "❌";

/** How many devices are in each state after a send. */
interface SendSummary
{
    readonly sent: number;
    readonly failed: number;
    readonly removed: number;
    readonly skipped: number;
}

type DevicesStatus = "idle" | "loading" | "loaded" | "failed";

function isCount(value: unknown): value is number
{
    return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function summaryOf(body: unknown): SendSummary | null
{
    if (typeof body !== "object" || body === null)
    {
        return null;
    }
    const { sent, failed, removed, skipped } = body as Record<string, unknown>;
    if (!isCount(sent) || !isCount(failed) || !isCount(removed) || !isCount(skipped))
    {
        return null;
    }
    return { sent, failed, removed, skipped };
}

function isAccepted(body: unknown): boolean
{
    return typeof body === "object" && body !== null && "status" in body && body.status === "accepted";
}

function dataBytes(data: Readonly<Record<string, string>>): number
{
    return new TextEncoder().encode(Object.entries(data).flat().join("")).length;
}

/** @brief Props of SendMessageSection. */
export interface SendMessageSectionProps
{
    readonly session: Session;
}

/**
 * @brief Sends a message to the devices of the account, with every option of the API.
 */
export function SendMessageSection({ session }: SendMessageSectionProps): ReactElement
{
    const text = useStrings(strings);
    const { language } = useLanguage();
    const [typed, setTyped] = useState("");
    // Null until edited, so the default title follows the language.
    const [editedTitle, setEditedTitle] = useState<string | null>(null);
    const [priority, setPriority] = useState<Priority>("default");
    const [channel, setChannel] = useState("");
    const [excludedToken, setExcludedToken] = useState("");
    const [wait, setWait] = useState(true);
    const [devices, setDevices] = useState<readonly Device[]>([]);
    const [devicesStatus, setDevicesStatus] = useState<DevicesStatus>("idle");
    const [tooLarge, setTooLarge] = useState(false);
    const [busy, setBusy] = useState(false);
    const submitting = useRef(false);
    const title = editedTitle ?? text.sendMessage.message.title;

    const loadDevices = async (): Promise<void> =>
    {
        setDevicesStatus("loading");
        const result = await getDevices(session.token);
        switch (result.kind)
        {
            case "success":
                setDevices(result.devices);
                setExcludedToken((current) => result.devices.some((device) => device.token === current) ? current : "");
                setDevicesStatus("loaded");
                break;
            case "unauthorized":
                expireSession();
                break;
            default:
                setDevicesStatus("failed");
                break;
        }
    };

    const buildData = (): Record<string, string> =>
    {
        const data: Record<string, string> = { message: typed, timestamp: Date.now().toString() };
        if (title.trim() !== "")
        {
            data.title = title;
        }
        if (priority !== "default")
        {
            data.priority = priority;
        }
        if (channel.trim() !== "")
        {
            data.channel = channel.trim();
        }
        return data;
    };

    // The other options are kept for the next message.
    const resetMessage = (): void =>
    {
        setTyped("");
        setEditedTitle(null);
        setChannel("");
    };

    const showSummary = (summary: SendSummary): void =>
    {
        const delivered = summary.sent > 0;
        toast(
            <>
                <p>{delivered ? text.sendMessage.success : text.sendMessage.noDeviceReached}</p>
                <p className="text-sm">{formatString(text.sendMessage.summary, { ...summary })}</p>
            </>,
            { icon: delivered ? SUCCESS_ICON : ERROR_ICON, duration: SUMMARY_DURATION_MS },
        );
        if (delivered)
        {
            resetMessage();
        }
    };

    const handleSubmit = async (): Promise<void> =>
    {
        if (submitting.current)
        {
            return;
        }
        const data = buildData();
        const exceedsLimit = dataBytes(data) > MAX_DATA_BYTES;
        setTooLarge(exceedsLimit);
        if (exceedsLimit)
        {
            return;
        }
        submitting.current = true;
        setBusy(true);

        const body = {
            data,
            wait,
            ...(excludedToken !== "" ? { exclude_device_token: excludedToken } : {}),
        };
        const result = await send("POST", `/v1/users/${session.userId}/messages`, { token: session.token, body });
        const succeeded = result.kind === "response" && isSuccessStatus(result.status);
        const summary = succeeded ? summaryOf(result.body) : null;

        if (summary !== null)
        {
            showSummary(summary);
        }
        else if (succeeded && isAccepted(result.body))
        {
            resetMessage();
            toast(text.sendMessage.accepted, { icon: SUCCESS_ICON });
        }
        else
        {
            toast(text.sendMessage.error, { icon: ERROR_ICON });
        }

        setBusy(false);
        submitting.current = false;
    };

    let excludeHint: string = text.sendMessage.exclude.hint;
    if (devicesStatus === "loading")
    {
        excludeHint = text.sendMessage.exclude.loading;
    }
    else if (devicesStatus === "loaded" && devices.length === 0)
    {
        excludeHint = text.listDevices.noDevices;
    }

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
                    label={text.sendMessage.titleLabel}
                    name="messageTitle"
                    autoComplete="off"
                    value={title}
                    disabled={busy}
                    onChange={(event) =>
                    {
                        setEditedTitle(event.target.value);
                        setTooLarge(false);
                    }}
                />
                <TextField
                    label={text.sendMessage.prompt}
                    name="messageToSend"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={typed}
                    error={tooLarge ? text.sendMessage.tooLarge : undefined}
                    disabled={busy}
                    onChange={(event) =>
                    {
                        setTyped(event.target.value);
                        setTooLarge(false);
                    }}
                />
                <details
                    onToggle={(event) =>
                    {
                        // Loaded on each opening, so a failed or stale list can be refreshed.
                        if (event.currentTarget.open)
                        {
                            void loadDevices();
                        }
                    }}
                >
                    <summary className="cursor-pointer text-sm font-medium text-ink">{text.sendMessage.advanced}</summary>
                    <div className="mt-4 space-y-4">
                        <Select
                            label={text.sendMessage.priority.label}
                            name="messagePriority"
                            value={priority}
                            disabled={busy}
                            onChange={(event) =>
                            {
                                setPriority(event.target.value as Priority);
                            }}
                        >
                            {PRIORITIES.map((value) => (
                                <option key={value} value={value}>{text.sendMessage.priority[value]}</option>
                            ))}
                        </Select>
                        <TextField
                            label={text.sendMessage.channel.label}
                            hint={text.sendMessage.channel.hint}
                            name="messageChannel"
                            autoComplete="off"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            value={channel}
                            disabled={busy}
                            onChange={(event) =>
                            {
                                setChannel(event.target.value);
                                setTooLarge(false);
                            }}
                        />
                        <Select
                            label={text.sendMessage.exclude.label}
                            hint={excludeHint}
                            error={devicesStatus === "failed" ? text.sendMessage.exclude.failed : undefined}
                            name="messageExcludedDevice"
                            value={excludedToken}
                            disabled={busy}
                            onChange={(event) =>
                            {
                                setExcludedToken(event.target.value);
                            }}
                        >
                            <option value="">{text.sendMessage.exclude.none}</option>
                            {devices.map((device) => (
                                <option key={device.token} value={device.token}>
                                    {`${device.name} (${device.platform}, ${new Date(device.last_seen).toLocaleString(DATE_LOCALES[language])})`}
                                </option>
                            ))}
                        </Select>
                        <Checkbox
                            label={text.sendMessage.wait.label}
                            hint={text.sendMessage.wait.hint}
                            name="messageWait"
                            checked={wait}
                            disabled={busy}
                            onChange={(event) =>
                            {
                                setWait(event.target.checked);
                            }}
                        />
                    </div>
                </details>
                <Button type="submit" disabled={busy} aria-busy={busy}>
                    {busy ? text.sendMessage.submitting : text.sendMessage.submit}
                </Button>
            </form>
        </section>
    );
}
