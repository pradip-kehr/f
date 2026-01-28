import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { changeChallengeReelStatus, createChallenge, deleteChallenge, updateChallenge, uploadChallengeIntroVideo } from "./challengeAPI";
import { ChallengeRequest } from "./challengeType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    },
    arguments: {
        id: string;
        createChallengeReq: ChallengeRequest;
        changeChallengeReelStatusReq: {
            reelId: string;
            userId: string;
            challenge_id: string;
            status: string;
        }
        uploadChallengeIntroVideoReq: { name: string; file_extension: string ,hash: string };
    },
    identity: CognitoIdentity,
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('ChallengeWriteServiceLambda Warmed up!');
        return 'ChallengeWriteService Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "createChallenge":
            return createChallenge(event.arguments.createChallengeReq, event.identity.username);
        case "updateChallenge":
            return updateChallenge(event.arguments.createChallengeReq, event.identity.username);
        case "changeChallengeReelStatus":
            return changeChallengeReelStatus(event.arguments.changeChallengeReelStatusReq, event.identity.username);
        case "uploadChallengeIntroVideo":
            return uploadChallengeIntroVideo(event.arguments.uploadChallengeIntroVideoReq, event.identity.username);
        case "deleteChallenge":
            return deleteChallenge(event.arguments.id, event.identity.username);
        default:
            return "Unable to process request for field"
    }
}
