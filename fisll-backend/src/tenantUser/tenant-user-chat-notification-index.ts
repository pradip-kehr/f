import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { getAgoraChatUsers, getAgoraGroupAndChat, getUserAchievementsFromAdmin, getUserChatToken, sendNotifications } from "./createNewUser";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    identity: {
        username: string;
    },
    arguments: {
        user_ids: string[];
        user_id?: string;
        type?: string;
        sendNotificationRequest: {
            userIds: string[];
            title: string;
            body: string;
            extra: string;
        };
        getAgoraGroupAndChatRequest: {
            list: {
                id: string;
                type: "GROUP" | "CHAT"
            }[]
        };
    };
};

export const handler = async (event: AppSyncEvent) => {
    const username = event.identity.username;
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event?.info?.fieldName) {
        case "getUserChatToken":
            return getUserChatToken(username);
        case "getUserAchievementsFromAdmin":
            return getUserAchievementsFromAdmin(event.arguments.user_id!, event.arguments.type!, username);
        case "getAgoraChatUsers":
            return getAgoraChatUsers(event.arguments.user_ids, username);
        case "getAgoraGroupAndChat":
            return getAgoraGroupAndChat(event.arguments.getAgoraGroupAndChatRequest, username);
        case "sendNotifications":
            return sendNotifications(event.arguments.sendNotificationRequest, username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
