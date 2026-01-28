import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { createGroup, deleteGroup, getGroupDetails, getGroupsList, updateGroup } from "./groupAPI";
import { createGroupRequests, getGroupsListRequest, updateGroupRequest } from "./groupsType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        createGroupRequests: createGroupRequests
        updateGroupRequest: updateGroupRequest
        getGroupsListRequest: getGroupsListRequest
        group_id: string
    };
    source?: string;
    identity: CognitoIdentity
};
export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('GroupsLambda Warmed up!');
        return 'Groups Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "createGroup":
            return createGroup(event.arguments.createGroupRequests, event.identity.username);
        case "updateGroup":
            return updateGroup(event.arguments.updateGroupRequest, event.identity.username);
        case "getGroupsList":
            return getGroupsList(event.arguments.getGroupsListRequest, event.identity.username);
        case "getGroupDetails":
            return getGroupDetails(event.arguments.group_id, event.identity.username);
        case "deleteGroup":
            return deleteGroup(event.arguments.group_id, event.identity.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
