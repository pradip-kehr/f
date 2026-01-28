import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { addGroupMembers, demoteFromAdmin, promoteToAdmin, removeGroupMembers } from "./groupAPI";
import { AddRemoveGroupMemberRequest, promoteToAdminRequest } from "./groupsType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        promoteToAdminRequest: promoteToAdminRequest
        addRemoveGroupMemberRequest: AddRemoveGroupMemberRequest
    };
    source?: string;
    identity: CognitoIdentity
};
export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.log('Groups Admin Lambda Warmed up!');
        return 'Groups Admin Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "promoteToAdmin":
            return promoteToAdmin(event.arguments.promoteToAdminRequest, event.identity.username);
        case "demoteFromAdmin":
            return demoteFromAdmin(event.arguments.promoteToAdminRequest, event.identity.username);
        case "addGroupMembers":
            return addGroupMembers(event.arguments.addRemoveGroupMemberRequest, event.identity.username);
        case "removeGroupMembers":
            return removeGroupMembers(event.arguments.addRemoveGroupMemberRequest, event.identity.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
