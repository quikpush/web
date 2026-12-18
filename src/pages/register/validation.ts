// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

/** @brief The password must have at least this many characters. */
export const MIN_PASSWORD_LENGTH = 12;

/** @brief A form field that can be invalid. */
export type RegisterField = "username" | "email" | "password" | "confirmPassword";

/** @brief Why a field is invalid. */
export type RegisterProblem = "required" | "emailInvalid" | "passwordTooShort" | "passwordMismatch";

/** @brief The problem of each invalid field. Valid fields are absent. */
export type RegisterProblems = Partial<Record<RegisterField, RegisterProblem>>;

/** @brief What the visitor entered. */
export interface RegisterValues
{
    /** @brief Already trimmed. */
    readonly username: string;
    /** @brief Already trimmed. */
    readonly email: string;
    /** @brief As typed. Passwords are never trimmed. */
    readonly password: string;
    /** @brief As typed. */
    readonly confirmPassword: string;
}

/** @brief Order in which fields are checked and focused. */
export const REGISTER_FIELD_ORDER: readonly RegisterField[] = ["username", "email", "password", "confirmPassword"];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * @brief Checks the registration form: all fields filled, email format, 12 or more characters, passwords match.
 * @param values The entered values.
 * @returns The problems found, empty when the form is valid.
 */
export function validateRegistration(values: RegisterValues): RegisterProblems
{
    const problems: RegisterProblems = {};
    if (values.username === "")
    {
        problems.username = "required";
    }
    if (values.email === "")
    {
        problems.email = "required";
    }
    else if (!EMAIL_PATTERN.test(values.email))
    {
        problems.email = "emailInvalid";
    }
    if (values.password === "")
    {
        problems.password = "required";
    }
    else if (Array.from(values.password).length < MIN_PASSWORD_LENGTH)
    {
        problems.password = "passwordTooShort";
    }
    if (values.confirmPassword === "")
    {
        problems.confirmPassword = "required";
    }
    else if (values.confirmPassword !== values.password)
    {
        problems.confirmPassword = "passwordMismatch";
    }
    return problems;
}
