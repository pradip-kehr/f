import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { SaveReelType, UploadVideoSignedUrlArgType } from "../models/reels";
import { updateReelStatus, createReel, deleteReelData, generateUploadVideoSignedUrl, updateReelData, updateReelChallenge, updateReelVisibility } from "./reelManagementAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        status: string;
        visibility: string;
        uploadVideoSignedUrlReq: UploadVideoSignedUrlArgType
        createReelReq: SaveReelType
        updateReelReq: SaveReelType
        updateReelChallengeReq: { id: string, challenge_id: string, challenge_tag: string }
    };
    source?: string;
    identity: CognitoIdentity
};
export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('ReelsWriteLambda Warmed up!');
        return 'ReelsWriteLambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        // Mutation/Write Operations
        case "generateUploadVideoSignedUrl":
            return generateUploadVideoSignedUrl(event.arguments.uploadVideoSignedUrlReq);
        case "createReel":
            return createReel(event.arguments.createReelReq, event?.identity.username);
        case "updateReelData":
            return updateReelData(event.arguments.updateReelReq, event?.identity.username);
        case "deleteReelData":
            return deleteReelData(event.arguments.id, event?.identity.username); // Assuming event.identity.username is available
        case "updateReelStatus":
            return updateReelStatus(event.arguments.id, event?.arguments?.status, event?.identity.username); // Assuming event.identity.username is available
        case "updateReelVisibility":
            return updateReelVisibility(event.arguments.id, event.arguments.visibility);
        case "updateReelChallenge":
            return updateReelChallenge(event.arguments.updateReelChallengeReq, event?.identity.username);
            
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
