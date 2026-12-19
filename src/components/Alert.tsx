// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement, type ReactNode } from "react";
import { useCommon } from "../i18n";
import { classNames } from "./classNames";

/** @brief Kind of alert. */
export type AlertVariant = "info" | "success" | "warning" | "error";

/** @brief Props of Alert. */
export interface AlertProps
{
    readonly variant?: AlertVariant;
    /** @brief Optional bold first line. */
    readonly title?: string | undefined;
    readonly children?: ReactNode;
    readonly className?: string | undefined;
    /** @brief Optional id, so a field or form can reference it with aria-describedby. */
    readonly id?: string | undefined;
}

const VARIANT_CLASSES: Readonly<Record<AlertVariant, string>> = {
    info: "border-accent/30 bg-brand/10 text-accent",
    success: "border-success-ink/30 bg-success-ink/10 text-success-ink",
    warning: "border-warning-ink/30 bg-warning-ink/10 text-warning-ink",
    error: "border-danger-ink/30 bg-danger/20 text-danger-ink",
};

/**
 * @brief A message box. Errors use role="alert" so they are announced at once; the others use role="status".
 * A visually hidden label states the kind, so it is not conveyed by colour alone.
 */
export function Alert({ variant = "info", title, children, className, id }: AlertProps): ReactElement
{
    const common = useCommon();
    const label = common.alerts[variant];
    return (
        <div
            id={id}
            role={variant === "error" ? "alert" : "status"}
            className={classNames("rounded-control border px-4 py-3 text-sm", VARIANT_CLASSES[variant], className)}
        >
            <span className="sr-only">{label}: </span>
            {title !== undefined && <p className="font-semibold">{title}</p>}
            <div className={classNames(title !== undefined && "mt-1")}>{children}</div>
        </div>
    );
}
