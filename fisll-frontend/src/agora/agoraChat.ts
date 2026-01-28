import { useEffect, useRef, useState } from "react";
import { initConnection } from "./chatClient";
import { useGetUserToken } from "@/services/cohortsGroup";
import { AgoraChat } from "agora-chat";

export const useAgoraChat = (username: string): AgoraChat.Connection | null => {
    const clientRef = useRef<any>(null);
    const [ready, setReady] = useState(false);

    const { data: tokenData, isLoading: tokenLoading } = useGetUserToken();
    useEffect(() => {
        if (tokenLoading) return;
        if (!username || !tokenData) return;
        if (clientRef.current) return; // already initialized

        const setup = async () => {
            const chat = await initConnection(username, tokenData);
            if (!chat) return;
            chat.addEventHandler("chatEvents", {
                onConnected: () => console.log("Connected to Agora Chat!"),
                onDisconnected: () => console.log("Chat disconnected"),
                onTextMessage: (msg: any) => console.log("Received:", msg),
                onError: (error) => console.log("Chat error:", error),
            });

            clientRef.current = chat;
            setReady(true);
        };
        setup();
    }, [username, tokenData, tokenLoading]);

    return ready ? clientRef.current : null;
};

