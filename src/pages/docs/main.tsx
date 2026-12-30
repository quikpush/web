// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { mountPage } from "../../bootstrap";
import { DocsPage } from "./DocsPage";
import { isDocName } from "./sidebar";

const name = document.getElementById("root")?.dataset.doc;

mountPage(<DocsPage doc={isDocName(name) ? name : null} />);
