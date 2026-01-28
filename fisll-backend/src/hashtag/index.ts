import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { getSearchHashtags } from "./hashTagAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        searchText: string;
    };
    identity: CognitoIdentity;
    source?: string;
}

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === "aws.events") {
        return "Like Lambda Warmed up!";
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "getSearchHashtags":
            return getSearchHashtags(event.arguments.searchText, event?.identity?.username);
        default:
            return `Unable to process request for field`;
    }
};
