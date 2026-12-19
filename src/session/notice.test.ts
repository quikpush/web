// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, vi } from "vitest";
import { NOTICE_KINDS, NOTICE_STORAGE_KEY, setNotice, takeNotice } from "./notice";

describe("notices", () =>
{
    it.each(NOTICE_KINDS)("round-trips a %s notice", (kind) =>
    {
        setNotice({ kind });
        expect(takeNotice()).toEqual({ kind });
    });

    it("keeps the username of a registered notice", () =>
    {
        setNotice({ kind: "registered", username: "ada" });
        expect(takeNotice()).toEqual({ kind: "registered", username: "ada" });
    });

    it("is read once and then removed", () =>
    {
        setNotice({ kind: "signed-out" });
        expect(takeNotice()).not.toBeNull();
        expect(takeNotice()).toBeNull();
        expect(window.sessionStorage.getItem(NOTICE_STORAGE_KEY)).toBeNull();
    });

    it("returns null when there is none", () =>
    {
        expect(takeNotice()).toBeNull();
    });

    it.each([
        ["not JSON", "{oops"],
        ["unknown kind", JSON.stringify({ kind: "hacked" })],
        ["kind of the wrong type", JSON.stringify({ kind: 3 })],
        ["null", "null"],
        ["a string", "\"registered\""],
    ])("drops a malformed notice (%s) and removes it", (_name, raw) =>
    {
        window.sessionStorage.setItem(NOTICE_STORAGE_KEY, raw);
        expect(takeNotice()).toBeNull();
        expect(window.sessionStorage.getItem(NOTICE_STORAGE_KEY)).toBeNull();
    });

    it("ignores a username that is not a string", () =>
    {
        window.sessionStorage.setItem(NOTICE_STORAGE_KEY, JSON.stringify({ kind: "registered", username: 7 }));
        expect(takeNotice()).toEqual({ kind: "registered" });
    });

    it("tolerates storage that throws", () =>
    {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() =>
        {
            throw new Error("blocked");
        });
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() =>
        {
            throw new Error("blocked");
        });
        expect(() =>
        {
            setNotice({ kind: "signed-out" });
        }).not.toThrow();
        expect(takeNotice()).toBeNull();
    });
});
