// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ComponentPropsWithRef, type ReactElement } from "react";
import { classNames } from "./classNames";

/** @brief Visual style of a button. */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

/** @brief Size of a button. */
export type ButtonSize = "sm" | "md" | "lg";

const BASE = "inline-flex items-center justify-center gap-2 rounded-control font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

const VARIANTS: Readonly<Record<ButtonVariant, string>> = {
    primary: "bg-brand text-white hover:bg-brand-hover active:bg-brand-active",
    secondary: "border border-line-strong bg-surface-raised text-ink hover:bg-white/10",
    ghost: "text-ink-muted hover:bg-white/5 hover:text-ink",
    danger: "bg-danger text-white hover:bg-danger-hover",
};

const SIZES: Readonly<Record<ButtonSize, string>> = {
    sm: "h-9 px-3 text-sm",
    md: "h-10 px-4 text-sm",
    lg: "h-12 px-6 text-base",
};

/**
 * @brief Builds the class names of a button, for elements that cannot use Button or LinkButton.
 * @param variant Visual style.
 * @param size Size.
 */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md"): string
{
    return classNames(BASE, VARIANTS[variant], SIZES[size]);
}

/** @brief Props of Button. */
export interface ButtonProps extends ComponentPropsWithRef<"button">
{
    readonly variant?: ButtonVariant;
    readonly size?: ButtonSize;
}

/**
 * @brief A button. `type` defaults to "button" so it never submits a form by accident.
 */
export function Button({ variant = "primary", size = "md", className, type = "button", ...rest }: ButtonProps): ReactElement
{
    return <button type={type} className={classNames(buttonClasses(variant, size), className)} {...rest} />;
}

/** @brief Props of LinkButton. */
export interface LinkButtonProps extends ComponentPropsWithRef<"a">
{
    /** @brief Root-absolute path or full URL. */
    readonly href: string;
    readonly variant?: ButtonVariant;
    readonly size?: ButtonSize;
}

/**
 * @brief A link that looks like a button.
 */
export function LinkButton({ variant = "primary", size = "md", className, ...rest }: LinkButtonProps): ReactElement
{
    return <a className={classNames(buttonClasses(variant, size), className)} {...rest} />;
}
