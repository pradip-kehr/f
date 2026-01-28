
import { useEffect, useContext, useRef } from "react";
import { UNSAFE_NavigationContext } from "react-router";

type NavigationTx = {
    action: "PUSH" | "REPLACE";
    location: any;
    retry: () => void;
};

export function useLeavePageWarning({ enabled,message }: { enabled: boolean, message?: string }) {
    console.log("useLeavePageWarning", enabled);
    const { navigator } = useContext(UNSAFE_NavigationContext);

    const originalPush = useRef(navigator.push);
    const originalReplace = useRef(navigator.replace);

    useEffect(() => {
        if (!enabled) return;

        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            (event as any).returnValue = "";
        };

        window.addEventListener("beforeunload", handleBeforeUnload);

        return () => {
            window.removeEventListener("beforeunload", handleBeforeUnload);
        };
    }, [enabled]);

    useEffect(() => {
        if (!enabled) {
            navigator.push = originalPush.current;
            navigator.replace = originalReplace.current;
            return;
        }

        const blocker = (tx: NavigationTx) => {
            const confirmLeave = window.confirm(
               message || "Are you sure you want to leave this page?"
            );
            if (confirmLeave) {
                tx.retry();
            }
        };

        navigator.push = (...args: Parameters<typeof navigator.push>) =>
            blocker({
                action: "PUSH",
                location: args[0],
                retry: () => originalPush.current(...args),
            });

        navigator.replace = (...args: Parameters<typeof navigator.replace>) =>
            blocker({
                action: "REPLACE",
                location: args[0],
                retry: () => originalReplace.current(...args),
            });

        return () => {
            navigator.push = originalPush.current;
            navigator.replace = originalReplace.current;
        };
    }, [enabled, navigator]);
}
