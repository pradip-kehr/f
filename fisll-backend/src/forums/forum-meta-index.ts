import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { CreateForumReplyRequest, uploadForumImageSignURLRequest, CreateForumLikeRequest, CreateForumFavouriteRequest, CreateForumReplyLikeRequest } from "../models/forums";
import { createForumReply, uploadForumImageSignURL, uploadForumReplyImageSignURL, createForumLike, createForumFavourite, createForumReplyLike } from "./forumApis";
//
type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        uploadForumImageSignURLReq: uploadForumImageSignURLRequest;
        createForumReplyReq: CreateForumReplyRequest;
        createForumLikeReq: CreateForumLikeRequest;
        createForumFavouriteReq: CreateForumFavouriteRequest;
        createForumReplyLikeReq: CreateForumReplyLikeRequest;
        uploadForumReplyImageSignURLReq: uploadForumImageSignURLRequest;
    };
    identity: CognitoIdentity;
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === "aws.events") {
        return "Forum Meta Lambda Warmed up!";
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "uploadForumImageSignURL":
            return uploadForumImageSignURL(event.arguments.uploadForumImageSignURLReq, event.identity.username);
        case "createForumReply":
            return createForumReply(event.arguments.createForumReplyReq, event.identity.username);
        case "createForumLike":
            return createForumLike(event.arguments.createForumLikeReq, event.identity.username);
        case "createForumFavourite":
            return createForumFavourite(event.arguments.createForumFavouriteReq, event.identity.username);
        case "createForumReplyLike":
            return createForumReplyLike(event.arguments.createForumReplyLikeReq, event.identity.username);
        case "uploadForumReplyImageSignURL":
            return uploadForumReplyImageSignURL(event.arguments.uploadForumReplyImageSignURLReq, event.identity.username);

        default:
            return `Unable to process request for fald: ${event.info.fieldName}`;
    }
};
