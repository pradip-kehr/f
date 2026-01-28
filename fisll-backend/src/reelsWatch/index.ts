import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { getPreviouslyWatchedReels, reelsWatch } from "./reelManagementAPI"
import { previouslyWatchedReelsRequest, reelsWatchRequest } from "./reelManagementType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        reelsWatchRequest: reelsWatchRequest,
        getPreviouslyWatchedReelsRequest: previouslyWatchedReelsRequest
    };
    source?: string;
    identity: CognitoIdentity
};
export const handler = async (event: AppSyncEvent) => {
    if(event?.source === 'aws.events'){
        console.info('ReelsWatchLambda Warmed up!');
        return 'ReelsWatch Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "reelsWatch":
            return reelsWatch(event.arguments.reelsWatchRequest, event.identity.username);        
        case "getPreviouslyWatchedReels":
            return getPreviouslyWatchedReels(event.arguments.getPreviouslyWatchedReelsRequest, event.identity.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
