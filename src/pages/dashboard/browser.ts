// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

export interface BrowserDevice
{
    id: string;   // real unique key
    name: string; // display label, editable
    browser: string;
}

const KEY = "quikpush.device";
let cached: BrowserDevice | null = null;

function detectBrowser(ua: string): string
{
    if ("brave" in navigator)
    {
        return "Brave";
    }

    // Order matters: most browsers also claim to be Chrome and/or Safari
    if (/Edg(e|A|iOS)?\//.test(ua))
    {
        return "Edge";
    }
    if (/OPR\/|OPiOS\//.test(ua))
    {
        return "Opera";
    }
    if (ua.includes("SamsungBrowser/"))
    {
        return "Samsung Internet";
    }
    if (/Firefox\/|FxiOS\//.test(ua))
    {
        return "Firefox";
    }
    if (/Chrome\/|CriOS\//.test(ua))
    {
        return "Chrome";
    }
    if (ua.includes("Safari/"))
    {
        return "Safari";
    }
    return "Browser";
}

function detectOS(ua: string): string
{
    if (/iPhone|iPod/.test(ua))
    {
        return "iPhone";
    }
    // iPadOS reports itself as a Mac by default
    if (ua.includes("iPad") || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1))
    {
        return "iPad";
    }
    if (ua.includes("Android"))
    {
        return "Android";
    }
    if (ua.includes("Windows"))
    {
        return "Windows";
    }
    if (ua.includes("Macintosh"))
    {
        return "Mac";
    }
    if (ua.includes("CrOS"))
    {
        return "ChromeOS";
    }
    if (ua.includes("Linux"))
    {
        return "Linux";
    }
    return "Unknown OS";
}

function save(device: BrowserDevice): BrowserDevice
{
    cached = device;
    try
    {
        localStorage.setItem(KEY, JSON.stringify(device));
    }
    catch
    {
        /* storage blocked: lasts for this page only */
    }
    return device;
}

function isBrowserDevice(value: unknown): value is BrowserDevice
{
    if (typeof value !== "object" || value === null)
    {
        return false;
    }

    const device = value as Record<string, unknown>;
    return typeof device.id === "string" && device.id !== ""
        && typeof device.name === "string" && device.name !== ""
        && typeof device.browser === "string";
}

export function getBrowserDevice(): BrowserDevice
{
    if (cached)
    {
        return cached;
    }

    try
    {
        const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
        if (isBrowserDevice(stored))
        {
            cached = stored;
            return stored;
        }
    }
    catch
    {
        /* blocked or corrupt: recreate */
    }

    const id = crypto.randomUUID(); // needs HTTPS or localhost, as does Web Push
    const ua = navigator.userAgent;
    const browser = detectBrowser(ua);
    return save(
        {
            id,
            name: `${browser} on ${detectOS(ua)} (${id.slice(0, 4)})`,
            browser: browser,
        });
}

export function renameBrowserDevice(name: string): BrowserDevice
{
    const device = getBrowserDevice();
    const trimmed = name.trim();
    return trimmed ? save({ ...device, name: trimmed }) : device;
}
