import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { GetCommentsRequest, GetRepliesRequest, GetCommentsDataReq, GetCommentRepliesDataReq, lastEvaluatedKeyLike } from "../models/comment";
import { CognitoIdentity } from "../models/common";
import { getCommentReplies, getCommentRepliesData, getComments, getCommentsData, userCommentHistory } from "./commentAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        getCommentsRequest: GetCommentsRequest;
        getCommentsDataReq: GetCommentsDataReq;
        getRepliesReq: GetRepliesRequest;
        getCommentRepliesDataReq: GetCommentRepliesDataReq;
        exclusive_start_key: lastEvaluatedKeyLike;
    };
    identity: CognitoIdentity,
    source?: string
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('CommentReadLambda Warmed up!');
        return 'Comment Read Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "getComments":
            return getComments(event.arguments.getCommentsRequest, event.identity.username);
        case "getCommentsData":
            return getCommentsData(event.arguments.getCommentsDataReq, event?.identity.username);
        case "getCommentRepliesData":
            return getCommentRepliesData(event.arguments.getCommentRepliesDataReq, event?.identity.username);
        case "getCommentReplies":
            return getCommentReplies(event.arguments.getRepliesReq, event.identity.username);
        case "userCommentHistory":
            return userCommentHistory(event.arguments.id, event.arguments.exclusive_start_key, event.identity.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
