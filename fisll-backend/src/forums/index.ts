import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { CreateForumRequest, GetForumsRequest, GetForumDetailByIdRequest, UpdateForumRequest } from "../models/forums";
import { createForum, getForums, getForumDetailById, updateForum, deleteForum } from "./forumApis";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        forumId: string;
        createForumReq: CreateForumRequest;
        getForumsReq: GetForumsRequest;
        getForumDetailByIdReq: GetForumDetailByIdRequest;
        updateForumReq: UpdateForumRequest;
    };
    identity: CognitoIdentity;
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === "aws.events") {
        return "Like Lambda Warmed up!";
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "createForum":
            return createForum(event.arguments.createForumReq, event.identity.username);
        case "getForums":
            return getForums(event.arguments.getForumsReq, event.identity.username);
        case "updateForum":
            return updateForum(event.arguments.updateForumReq, event.identity.username);
        case "deleteForum":
            return deleteForum(event.arguments.forumId, event.identity.username);
        case "getForumDetailById":
            return getForumDetailById(event.arguments.getForumDetailByIdReq, event.identity.username);
        default:
            return `Unable to process request for fald: ${event.info.fieldName}`;
    }
};
