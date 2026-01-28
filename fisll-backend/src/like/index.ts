import { GetReelLikeType, LikeReelReq } from "../models/like";
import { CognitoIdentity } from "../models/common";
import { getReelLikes, getUserLikeHistory, likeReel } from "./likeApis";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";
//
type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        likeReelReq: LikeReelReq;
        getReelLikesReq: GetReelLikeType;
    };
    identity: CognitoIdentity,
    source?: string;
};
export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('LikeLambda Warmed up!');
        return 'Like Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "likeReel":
            return likeReel(event.arguments.likeReelReq, event.identity.username);
        case "getReelLikes":
            return getReelLikes(event.arguments.getReelLikesReq, event.identity.username);
        case "getUserLikeHistory":
            return getUserLikeHistory(event.arguments.id, event.identity.username);
        default:
            return `Unable to process request for fald: ${event.info.fieldName}`;
    }
};
