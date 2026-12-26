// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { type ReactElement } from "react";
import { Select, TextField } from "../../components";
import { formatString, useLanguage, useStrings, type Language } from "../../i18n";
import { strings } from "./strings";
import {
    PRESET_DAYS,
    addDays,
    resolveExpiration,
    toDateInputValue,
    type ExpirationChoice,
    type ExpirationValue,
} from "./tokenExpiration";

const LOCALES: Readonly<Record<Language, string>> = {
    en: "en-US",
    fr: "fr-CA",
};

/** @brief Props of ExpirationField. */
export interface ExpirationFieldProps
{
    readonly value: ExpirationValue;
    readonly onChange: (value: ExpirationValue) => void;
    readonly disabled?: boolean | undefined;
}

/**
 * @brief Picks when a new token expires: a preset, a custom date or never.
 */
export function ExpirationField({ value, onChange, disabled }: ExpirationFieldProps): ReactElement
{
    const text = useStrings(strings).api.create.expiration;
    const { language } = useLanguage();
    const now = new Date();
    const optionDate = new Intl.DateTimeFormat(LOCALES[language], { month: "short", day: "2-digit", year: "numeric" });
    const hintDate = new Intl.DateTimeFormat(LOCALES[language], { weekday: "short", month: "short", day: "numeric", year: "numeric" });
    const resolved = resolveExpiration(value, now);

    let hint: string | undefined;
    if (resolved.kind === "never")
    {
        hint = text.neverExpires;
    }
    else if (resolved.kind === "date")
    {
        hint = formatString(text.expiresOn, { date: hintDate.format(resolved.date) });
    }

    // An empty date is only incomplete, so it is not reported as an error.
    const invalidDate = resolved.kind === "unresolved" && value.customDate !== "";

    return (
        <div className="flex flex-col gap-3">
            <Select
                label={text.label}
                name="tokenExpiration"
                value={value.choice}
                hint={hint}
                disabled={disabled}
                onChange={(event) =>
                {
                    onChange({ ...value, choice: event.target.value as ExpirationChoice });
                }}
            >
                {PRESET_DAYS.map((days) => (
                    <option key={days} value={String(days)}>
                        {formatString(text.presetOption, { days, date: optionDate.format(addDays(now, days)) })}
                    </option>
                ))}
                <option value="custom">{text.custom}</option>
                <option value="none">{text.none}</option>
            </Select>
            {value.choice === "custom" && (
                <TextField
                    type="date"
                    label={text.customDate}
                    name="tokenExpirationDate"
                    min={toDateInputValue(addDays(now, 1))}
                    value={value.customDate}
                    error={invalidDate ? text.invalidDate : undefined}
                    disabled={disabled}
                    onChange={(event) =>
                    {
                        onChange({ ...value, customDate: event.target.value });
                    }}
                />
            )}
        </div>
    );
}
