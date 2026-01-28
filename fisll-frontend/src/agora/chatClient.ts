import AgoraChat from "agora-chat";
export const initConnection = async (userId: string, token: string) => {
    if (!userId || !token) {
        return null
    }
    const chatClient = new AgoraChat.connection({
        appKey: import.meta.env.VITE_AGORA_CHAT_APP_KEY,
    });
    chatClient.addEventHandler("connection", {
        onConnected: () => console.log("Agora Chat connected"),
        onDisconnected: () => console.log("Agora Chat disconnected"),
        onError: (err) => console.error("Agora Chat error:", err),        
    });
    try {
        chatClient.close();
        const res = await chatClient.open({
            user: userId,
            accessToken: token,
        });
        console.log("Agora Chat Login Success:", res);
    } catch (err) {
        console.error("Agora Chat Login Failed:", err);
    }

    return chatClient;

};
