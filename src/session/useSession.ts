// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from "react";
import { readSession, type Session } from "./session";

/**
 * @brief Reads the stored session once, when the component first renders.
 * @returns The session, or null when signed out.
 */
export function useSession(): Session | null
{
    const [session] = useState<Session | null>(() => readSession());
    return session;
}
