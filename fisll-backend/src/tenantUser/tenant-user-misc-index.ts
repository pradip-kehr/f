import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { getSpecificHashtagsUsed } from "../gamification/checkChallenageComplete";
import { addAllUserToGroup, addOldUserToAgora, getAudioFiles, getCurrentUserSubTitles } from "./createNewUser";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    identity: {
        username: string;
    },
    arguments: {
        user_id?: string;
        hashtags?: string;
    };
};

export const handler = async (event: AppSyncEvent) => {
    const username = event.identity.username;
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event?.info?.fieldName) {
        case "getAudioFiles":
            return getAudioFiles(username);
        case "getCurrentUserSubTitles":
            return getCurrentUserSubTitles(username);
        case "getSpecificHashtagsUsed":
            return getSpecificHashtagsUsed({ user_id: event.arguments.user_id!, hashtags: event.arguments.hashtags! }, username);
        case "addOldUserToAgora":
            return addOldUserToAgora(username);
        case "addAllUserToGroup":
            return addAllUserToGroup();
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
