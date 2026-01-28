import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { generateRefferalCode, getUserXpPointsHistory, getUserXpPointsHistoryAdmin, getuserReferrals } from "./createNewUser";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    identity: {
        username: string;
    },
    arguments: {
        page: number;
        pageSize: number;
        id: string;
    };
};

export const handler = async (event: AppSyncEvent) => {
    const username = event?.identity?.username;
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event?.info?.fieldName) {
        case "generateRefferalCode":
            return generateRefferalCode(username);
        case "getuserReferrals":
            return getuserReferrals(username, event.arguments.page, event.arguments.pageSize);
        case "getUserXpPointsHistory":
            return getUserXpPointsHistory(username, event.arguments.page, event.arguments.pageSize);
        case "getUserXpPointsHistoryAdmin":
            return getUserXpPointsHistoryAdmin(event.arguments.id, event.arguments.page, event.arguments.pageSize, username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
