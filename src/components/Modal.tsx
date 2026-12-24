// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useId, useLayoutEffect, useRef, type ReactElement, type ReactNode } from "react";
import { useCommon } from "../i18n";
import { Button } from "./Button";
import { classNames } from "./classNames";

/** @brief Maximum width of a modal. */
export type ModalSize = "sm" | "md" | "lg";

/** @brief Props of Modal. */
export interface ModalProps
{
    readonly open: boolean;
    /** @brief Called when the user asks to close: Escape, the close button or a click on the backdrop. */
    readonly onClose: () => void;
    /** @brief Heading, also the accessible name. */
    readonly title: string;
    /** @brief Optional text under the heading, also the accessible description. */
    readonly description?: string | undefined;
    readonly children?: ReactNode;
    /** @brief Optional row of buttons at the bottom. */
    readonly footer?: ReactNode;
    readonly size?: ModalSize;
}

const SIZES: Readonly<Record<ModalSize, string>> = {
    sm: "max-w-sm",
    md: "max-w-lg",
    lg: "max-w-2xl",
};

/**
 * @brief A modal dialog. Its content is mounted only while it is open, so the state inside resets on close.
 */
export function Modal({ open, ...rest }: ModalProps): ReactElement | null
{
    return open ? <ModalDialog {...rest} /> : null;
}

function ModalDialog({ onClose, title, description, children, footer, size = "md" }: Omit<ModalProps, "open">): ReactElement
{
    const common = useCommon();
    const titleId = useId();
    const descriptionId = useId();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const pressedBackdrop = useRef(false);

    // A layout effect, so close() runs while the dialog is still in the page and gives the focus back.
    useLayoutEffect(() =>
    {
        const dialog = dialogRef.current;
        dialog?.showModal();
        return () =>
        {
            dialog?.close();
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-describedby={description === undefined ? undefined : descriptionId}
            className={classNames(
                "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-card border border-line-strong bg-surface text-ink shadow-glow backdrop:bg-black/60 backdrop:backdrop-blur-sm",
                SIZES[size],
            )}
            onCancel={(event) =>
            {
                // A file input inside the modal also sends a cancel event.
                if (event.target === event.currentTarget)
                {
                    event.preventDefault();
                    onClose();
                }
            }}
            onClose={(event) =>
            {
                // The browser can close the dialog by itself. Ignore a late event if it is open again.
                if (event.target === event.currentTarget && !event.currentTarget.open)
                {
                    onClose();
                }
            }}
            onMouseDown={(event) =>
            {
                pressedBackdrop.current = event.target === event.currentTarget;
            }}
            onClick={(event) =>
            {
                // Both ends of the click must be on the backdrop, so selecting text past the edge does not close.
                if (pressedBackdrop.current && event.target === event.currentTarget)
                {
                    onClose();
                }
                pressedBackdrop.current = false;
            }}
        >
            <div className="relative p-6">
                <h2 id={titleId} className="pr-12 text-lg font-semibold">{title}</h2>
                {description !== undefined && <p id={descriptionId} className="mt-2 text-sm text-ink-muted">{description}</p>}
                {children !== undefined && <div className="mt-5">{children}</div>}
                {footer !== undefined && <div className="mt-6 flex flex-wrap justify-end gap-3">{footer}</div>}
                {/* Last in the page order, so the first control of the content gets the focus on opening. */}
                <Button variant="ghost" size="sm" className="absolute top-4 right-4" aria-label={common.close} onClick={onClose}>
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                        <path d="M3 3l10 10M13 3L3 13" />
                    </svg>
                </Button>
            </div>
        </dialog>
    );
}
