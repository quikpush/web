// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement, type Ref } from "react";
import { Alert } from "../../components";

/** @brief Props of FocusableAlert. */
export interface FocusableAlertProps
{
    /** @brief Receives the wrapper, so a form can move focus to the error after a failed submit. */
    readonly ref?: Ref<HTMLDivElement>;
    readonly children: string;
}

/**
 * @brief An error alert that can take focus. The alert itself is announced by its alert role.
 */
export function FocusableAlert({ ref, children }: FocusableAlertProps): ReactElement
{
    return (
        <div ref={ref} tabIndex={-1} className="mb-4 rounded-control focus-visible:outline-2 focus-visible:outline-accent">
            <Alert variant="error">{children}</Alert>
        </div>
    );
}
