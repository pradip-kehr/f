import { AgoraChat } from "agora-chat";

export const getGroupMessages = async (
    client: AgoraChat.Connection,
    groupId: string,
    limit: number = 20,
    cursor?: string | null
) => {
    try {
        if (!client) {
            return { messages: [], cursor: null };
        }
        const result = await client.getHistoryMessages({
            targetId: groupId,
            chatType: "groupChat",
            cursor: cursor,
            pageSize: limit,
        });
        console.log("getGroupMessages resultsss -->", result)
        return {
            messages: result?.messages || [],
            cursor: result?.cursor || null,
        };
    } catch (e) {
        console.error("getGroupMessages error:", e);
        return { messages: [], cursor: null };
    }
};

