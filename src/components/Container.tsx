// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement, type ReactNode } from "react";
import { classNames } from "./classNames";

/** @brief Width of a Container. */
export type ContainerWidth = "narrow" | "default" | "wide";

/** @brief Props of Container. */
export interface ContainerProps
{
    readonly width?: ContainerWidth;
    readonly children?: ReactNode;
    readonly className?: string | undefined;
}

const WIDTHS: Readonly<Record<ContainerWidth, string>> = {
    narrow: "max-w-md",
    default: "max-w-4xl",
    wide: "max-w-6xl",
};

/**
 * @brief Centres content with page padding. The header and footer use "wide".
 */
export function Container({ width = "default", children, className }: ContainerProps): ReactElement
{
    return <div className={classNames("mx-auto w-full px-4 sm:px-6", WIDTHS[width], className)}>{children}</div>;
}
