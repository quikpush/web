// Copyright (c) 2026 Michael Filion
// This code is licensed under the GNU Affero General Public License v3.0, with additional terms in NOTICE.
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState, type ReactElement } from "react";
import { expireSession, type Session } from "../../session";
import { useStrings } from "../../i18n";
import { strings } from "./strings";
import { Button, LoadingIndicator, Modal } from "../../components";
import { getDevices, type Device } from "./ListDevices";
import { navigateToError } from "../../navigation";

function AccessTokens({ session }: { readonly session: Session }): ReactElement
{
    const text = useStrings(strings);
    const [devices, setDevices] = useState<readonly Device[] | null>(null);
    const [open, setOpen] = useState(false);

    useEffect(() =>
    {
        let cancelled = false;
        void getDevices(session.token).then((result) =>
        {
            if (cancelled)
            {
                return;
            }
            switch (result.kind)
            {
                case "success":
                    setDevices(result.devices);
                    break;
                case "unauthorized":
                    expireSession();
                    break;
                case "unavailable":
                    navigateToError("unavailable", "dashboard");
                    break;
                case "rejected":
                case "unexpected":
                    navigateToError("unexpected", "dashboard");
                    break;
            }
        });
        return () =>
        {
            cancelled = true;
        };
    }, [session.token]);

    if(devices === null)
    {
        return (
            <LoadingIndicator />
        );
    }

    function handleDeleteToken(): void
    {
        console.log("Delete token");
        setOpen(false);
    }

    function onDisplayDeleteModal(): void
    {
        setOpen(true);
    }

    return (
        <div>
            <Modal
                open={open}
                onClose={() =>
                {
                    setOpen(false);
                }}
                title={text.api.deleteModalTitle}
                description={text.api.deleteModalDescription}
                footer={
                    <Button
                        variant="danger"
                        onClick={handleDeleteToken}>
                        {text.api.deleteModalConfirm}
                    </Button>
                }
            />
            <ul className="divide-y divide-line rounded-control border border-line">
                {devices.map((device) => (
                    <li className="flex items-center justify-between gap-4 p-4">
                        <div>
                            <h2 className="font-semibold">{device.name}</h2>
                            <p className="text-sm text-ink-muted">Never used • Expires on Thu, Dec 31 2026</p>
                        </div>
                        <Button variant="danger" onClick={onDisplayDeleteModal}>Delete</Button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export function ListApiKeysSection({ session }: { readonly session: Session }): ReactElement
{
    const text = useStrings(strings);
    const [open, setOpen] = useState(false);

    function handleCreate(): void
    {
        setOpen(false);
    }

    function onClick(): void
    {
        setOpen(true);
    }

    return (
        <section aria-labelledby="account-heading" className="rounded-card border border-line bg-surface p-6">
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-3xl font-semibold tracking-tight">{text.api.heading}</h1>
                <Button
                    variant="secondary"
                    onClick={() =>
                    {
                        onClick();
                        //setLoggingOut(true);
                        //void signOut();
                    }}
                >
                    {text.api.createButton}
                </Button>
            </div>
            <div className="w-full">
                <hr className="border-t border-gray-500 my-6" />
            </div>

            {text.api.description}
            <br/>
            <br/>

            <Modal
                open={open}
                onClose={() =>
                {
                    setOpen(false);
                }}
                title={text.api.addNewHeader}
                description={text.api.description}
                footer={<Button onClick={handleCreate}>{text.api.createButton}</Button>}
            >
                {/* form fields */}
            </Modal>

            <AccessTokens session={session}/>

            {/*const [open, setOpen] = useState(false);

<Button variant="secondary" onClick={() => { setOpen(true); }}>{text.api.createButton}</Button>

*/}
        </section>
    );
}
