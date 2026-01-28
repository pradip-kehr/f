import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { getCurrentUserBadges, getCurrentUserLevelDetails, getCurrentUserXps, getUserCoursesTimeLine, getUserViewReelsList } from "./createNewUser";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    identity: {
        username: string;
    },
    arguments: {
        id: string;
        page: number;
        pageSize: number;
        user_id?: string;
    };
};

export const handler = async (event: AppSyncEvent) => {
    const username = event.identity.username;
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event?.info?.fieldName) {
        case "getUserActivity":
            return getUserCoursesTimeLine(username);
        case "getUserViewReelsList":
            return getUserViewReelsList(event.arguments.id, event.arguments.page, event.arguments.pageSize, username);
        case "getCurrentUserLevelDetails":
            return getCurrentUserLevelDetails(username, event.arguments.user_id);
        case "getCurrentUserBadges":
            return getCurrentUserBadges(username, event.arguments.user_id);
        case "getCurrentUserXps":
            return getCurrentUserXps(username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
