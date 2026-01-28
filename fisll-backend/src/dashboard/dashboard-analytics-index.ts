import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { getNewReels, getTopCourseSubscribers, getTopHashtag } from "./dashboardAPIs";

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
    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "getNewReels":
            return getNewReels(event.arguments.interval, event.identity.username);
        case "getTopCourseSubscribers":
            return getTopCourseSubscribers(event.arguments.interval, event.identity.username);
        case "getTopHashtag":
            return getTopHashtag(event.arguments.interval, event.identity.username);
        default:
            return `Invalid field name`;
    }
};
