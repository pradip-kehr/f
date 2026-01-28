import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { getAllChallenges, getChallengeById, getChallengeByUserId, getChallengeReelStats, getChallengListStats, getReelsByChallengeId, uploadChallengeReelSignURL } from "./challengeAPI";
import { GetChallengeAdminRequest, GetChallengeReelsRequest, UploadChallengeReelSignedUrlArgType } from "./challengeType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    },
    arguments: {
        id: string;
        getAllChallengesReq: GetChallengeAdminRequest;
        getReelsByChallengeIdReq: GetChallengeReelsRequest;
        uploadChallengeReelSignURLReq: UploadChallengeReelSignedUrlArgType;
        user_id: string
        is_challenge: boolean
        page: number
        limit: number;
    },
    identity: CognitoIdentity,
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('ChallengeReadServiceLambda Warmed up!');
        return 'ChallengeReadService Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "getAllChallenges":
            return getAllChallenges(event.arguments.getAllChallengesReq, event.identity.username);
        case "getChallengListStats":
            return getChallengListStats(event.identity.username);
        case "getReelsByChallengeId":
            return getReelsByChallengeId(event.arguments.getReelsByChallengeIdReq, event.identity.username);
        case "uploadChallengeReelSignURL":
            return uploadChallengeReelSignURL(event.arguments.uploadChallengeReelSignURLReq, event.identity.username);
        case "getChallengeById":
            return getChallengeById(event.arguments.id, event.identity.username);
        case "getChallengeReelStats":
            return getChallengeReelStats(event.arguments.id, event.identity.username);
        case "getChallengeByUserId":
            return getChallengeByUserId(event.arguments.user_id, event.arguments.is_challenge, event.arguments.page, event.arguments.limit, event.identity.username);
        default:
            return "Unable to process request for field"
    }
}
