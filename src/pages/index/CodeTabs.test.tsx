// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CodeTabs, type CodeTabsLabels } from "./CodeTabs";
import { CODE_SAMPLES, type CodeSample } from "./codeSamples";

const LABELS: CodeTabsLabels = {
    tabsLabel: "Language",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Copy failed",
    copyLabel: "Copy the code sample",
};

const SAMPLES: readonly CodeSample[] = [
    { id: "a", label: "Alpha", commentStyle: "hash", code: "alpha code" },
    { id: "b", label: "Beta", commentStyle: "slash", code: "beta code" },
    { id: "c", label: "Gamma", commentStyle: "slash", code: "gamma code" },
];

describe("CodeTabs", () =>
{
    it("selects the first tab and shows its code", () =>
    {
        render(<CodeTabs samples={SAMPLES} labels={LABELS} />);
        expect(screen.getByRole("tablist", { name: "Language" })).toBeInTheDocument();
        expect(screen.getByRole("tab", { name: "Alpha", selected: true })).toBeInTheDocument();
        expect(screen.getByRole("tabpanel")).toHaveTextContent("alpha code");
    });

    it("selects a tab on click and labels the panel with it", async () =>
    {
        const user = userEvent.setup();
        render(<CodeTabs samples={SAMPLES} labels={LABELS} />);
        await user.click(screen.getByRole("tab", { name: "Beta" }));
        expect(screen.getByRole("tab", { name: "Beta" })).toHaveAttribute("aria-selected", "true");
        expect(screen.getByRole("tab", { name: "Alpha" })).toHaveAttribute("aria-selected", "false");
        expect(screen.getByRole("tabpanel", { name: "Beta" })).toHaveTextContent("beta code");
    });

    it("moves with the arrow keys, wrapping around, and keeps only the selected tab in the tab order", async () =>
    {
        const user = userEvent.setup();
        render(<CodeTabs samples={SAMPLES} labels={LABELS} />);
        screen.getByRole("tab", { name: "Alpha" }).focus();
        await user.keyboard("{ArrowRight}");
        expect(screen.getByRole("tab", { name: "Beta" })).toHaveFocus();
        expect(screen.getByRole("tab", { name: "Beta" })).toHaveAttribute("aria-selected", "true");
        expect(screen.getByRole("tab", { name: "Alpha" })).toHaveAttribute("tabindex", "-1");
        await user.keyboard("{ArrowLeft}{ArrowLeft}");
        expect(screen.getByRole("tab", { name: "Gamma" })).toHaveFocus();
        expect(screen.getByRole("tabpanel")).toHaveTextContent("gamma code");
        await user.keyboard("{ArrowRight}");
        expect(screen.getByRole("tab", { name: "Alpha" })).toHaveFocus();
    });

    it("jumps with Home and End", async () =>
    {
        const user = userEvent.setup();
        render(<CodeTabs samples={SAMPLES} labels={LABELS} />);
        screen.getByRole("tab", { name: "Alpha" }).focus();
        await user.keyboard("{End}");
        expect(screen.getByRole("tab", { name: "Gamma", selected: true })).toHaveFocus();
        await user.keyboard("{Home}");
        expect(screen.getByRole("tab", { name: "Alpha", selected: true })).toHaveFocus();
    });

    it("copies the code of the selected tab and says so", async () =>
    {
        const user = userEvent.setup();
        render(<CodeTabs samples={SAMPLES} labels={LABELS} />);
        await user.click(screen.getByRole("tab", { name: "Beta" }));
        await user.click(screen.getByRole("button", { name: "Copy the code sample" }));
        expect(await navigator.clipboard.readText()).toBe("beta code");
        expect(screen.getByRole("status")).toHaveTextContent("Copied");
        expect(screen.getByRole("button", { name: "Copy the code sample" })).toHaveTextContent("Copied");
    });

    it("reports a failed copy, then goes back to idle", async () =>
    {
        vi.useFakeTimers();
        vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
        render(<CodeTabs samples={SAMPLES} labels={LABELS} />);
        await act(async () =>
        {
            fireEvent.click(screen.getByRole("button", { name: "Copy the code sample" }));
            await Promise.resolve();
        });
        expect(screen.getByRole("status")).toHaveTextContent("Copy failed");
        await act(async () =>
        {
            await vi.advanceTimersByTimeAsync(2500);
        });
        expect(screen.getByRole("button", { name: "Copy the code sample" })).toHaveTextContent("Copy");
        expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });

    it("offers the curl sample first, and every sample posts the same fields", () =>
    {
        expect(CODE_SAMPLES[0]?.id).toBe("curl");
        expect(CODE_SAMPLES.map((sample) => sample.label)).toEqual(
            ["curl", "JavaScript", "Python", "C#", "Rust", "C++", "Java/Kotlin", "Swift"],
        );
        for (const sample of CODE_SAMPLES)
        {
            expect(sample.code, sample.id).toContain("https://api.quikpu.sh/v1/users/<user-uuid>/messages");
            expect(sample.code, sample.id).toContain("<session-token>");
            expect(sample.code, sample.id).toContain("deploys");
            expect(sample.code, sample.id).toContain("high");
        }
    });

    it("wraps the data of every sample in a call to the encrypt placeholder", () =>
    {
        for (const sample of CODE_SAMPLES)
        {
            expect(sample.code, sample.id).toMatch(/\bencrypt(\(| ')/i);
            expect(sample.code, sample.id).toContain("placeholder for the end-to-end encryption step");
        }
    });
});
