import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { checkAdminAuthorization } from "../helper";
import { CognitoIdentity } from "../models/common";
import { getUsersCounts, getDailyActiveUsers, getReelsViews } from "./dashboardAPIs";
import { getReelsLike } from "./dashboardDynamoAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        interval: string;
    };
    identity: CognitoIdentity;
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    const adminOnlyOperations: string[] = [
        "getUsersCounts",
        "getDailyActiveUsers",
        "getReelsViews",
        "getReelsLike",
    ];

    const authError = checkAdminAuthorization(event, adminOnlyOperations);
    if (authError) {
        return {
            success: authError.success,
            message: authError.message,
        };
    }

    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "getUsersCounts":
            return getUsersCounts(event.arguments.interval, event.identity.username);
        case "getDailyActiveUsers":
            return getDailyActiveUsers(event.arguments.interval, event.identity.username);
        case "getReelsViews":
            return getReelsViews(event.arguments.interval, event.identity.username);
        case "getReelsLike":
            return getReelsLike(event.arguments.interval, event.identity.username);
        default:
            return `Invalid field name`;
    }
};
