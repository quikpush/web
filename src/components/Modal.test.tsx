// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider, type Language } from "../i18n";
import { Modal } from "./Modal";

function modal(open: boolean, onClose: () => void, language: Language = "en"): ReactElement
{
    return (
        <StrictMode>
            <I18nProvider initialLanguage={language}>
                <Modal open={open} onClose={onClose} title="New token" description="Choose a name." footer={<button type="button">Save</button>}>
                    <p>Content</p>
                </Modal>
            </I18nProvider>
        </StrictMode>
    );
}

describe("Modal", () =>
{
    beforeEach(() =>
    {
        // jsdom does not implement the dialog methods.
        HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement): void
        {
            this.setAttribute("open", "");
        };
        HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement): void
        {
            this.removeAttribute("open");
        };
    });

    it("is in the page only while it is open", () =>
    {
        const { rerender } = render(modal(false, vi.fn()));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

        rerender(modal(true, vi.fn()));
        const dialog = screen.getByRole("dialog", { name: "New token" });
        expect(dialog).toHaveAttribute("open");
        expect(dialog).toHaveAccessibleDescription("Choose a name.");
        expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();

        rerender(modal(false, vi.fn()));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("asks to close from the translated close button", () =>
    {
        const onClose = vi.fn();
        render(modal(true, onClose, "fr"));
        fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
        expect(onClose).toHaveBeenCalledOnce();
    });

    it("leaves closing on Escape to the caller", () =>
    {
        const onClose = vi.fn();
        render(modal(true, onClose));
        const proceeded = fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
        expect(proceeded).toBe(false);
        expect(onClose).toHaveBeenCalledOnce();
    });

    it("reports a close made by the browser, but not a late event while open", () =>
    {
        const onClose = vi.fn();
        render(modal(true, onClose));
        const dialog = screen.getByRole("dialog");
        fireEvent(dialog, new Event("close"));
        expect(onClose).not.toHaveBeenCalled();

        dialog.removeAttribute("open");
        fireEvent(dialog, new Event("close"));
        expect(onClose).toHaveBeenCalledOnce();
    });

    it("closes on a backdrop click, but not when the press started in the content", () =>
    {
        const onClose = vi.fn();
        render(modal(true, onClose));
        const dialog = screen.getByRole("dialog");
        fireEvent.mouseDown(screen.getByText("Content"));
        fireEvent.click(dialog);
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.mouseDown(dialog);
        fireEvent.click(dialog);
        expect(onClose).toHaveBeenCalledOnce();
    });
});
