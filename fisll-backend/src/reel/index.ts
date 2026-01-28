import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { getReelsDataAdmin, getReelDetailById, getReels, getReelsWithoutChallenge, getUserReels, getReelsByTags, getSavedReels } from "./reelManagementAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        getReelRequest: { page: number, pageSize: number, category?: string, search?: string }
        getReelDataAdminRequest: { page: number, pageSize: number, status?: string, category?: string, search?: string }
        getReelsByTagReq: { page: number, pageSize: number, search: string }
        getSavedReelsRequest: { pageSize: number, exclusive_start_key?: string }
    };
    source?: string;
    identity: CognitoIdentity
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('ReelsReadLambda Warmed up!');
        return 'ReelsReadLambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        // Access/Read Operations
        case "getReelsDataAdmin":
            return getReelsDataAdmin(event.arguments.getReelDataAdminRequest);
        case "getReelsWithoutChallenge":
            return getReelsWithoutChallenge(event.arguments.getReelDataAdminRequest, event?.identity.username);
        case "getReels":
            return getReels(event.arguments.getReelRequest, event?.identity.username);
        case "getUserReels":
            return getUserReels(event.arguments.getReelRequest, event?.identity.username);
        case "getSavedReels":
            return getSavedReels(event.arguments.getSavedReelsRequest, event?.identity.username);
        case "getReelsByTags":
            return getReelsByTags(event.arguments.getReelsByTagReq, event?.identity.username);
        case "getReelDetailById":
            return getReelDetailById(event?.arguments?.id, event?.identity.username);
             
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
