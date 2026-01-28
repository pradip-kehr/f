import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { getReelTotalLikesAndComments, saveReelShareCount, getUserReelView, saveReel } from "./reelManagementAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        saveReelShareCountReq: { reelId: string, userId: string }
        saveReelRequest: { reelId: string, userId: string }
    };
    source?: string;
    identity: CognitoIdentity
};
export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('ReelsInteractionLambda Warmed up!');
        return 'ReelsInteractionLambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        // Interactions Operations
        case "saveReel":
            return saveReel(event.arguments.saveReelRequest, event?.identity.username);
        case "saveReelShareCount":
            return saveReelShareCount(event.arguments.saveReelShareCountReq, event?.identity.username);
        case "getUserReelView":
            return getUserReelView(event.arguments.id, event.identity.username);
        case "getReelTotalLikesAndComments":
            return getReelTotalLikesAndComments(event?.arguments?.id, event?.identity.username);  
            
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
