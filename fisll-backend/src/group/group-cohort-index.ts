import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { getBranchIoMetaData, getCohortGroupLeaveRequest, getGroupDetailsForAdmin, leaveRequestApprovedReject } from "./groupAPI";
import { createCohortGroup } from "./groupCohortsAPI";
import { createGroupRequests, leaveGroupRequest } from "./groupsType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        createGroupRequests: createGroupRequests
        group_id: string
        url: string
        leaveGroupRequest: leaveGroupRequest
    };
    source?: string;
    identity: CognitoIdentity
};
export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.log('Group Cohort Lambda Warmed up!');
        return 'Group Cohort Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "createCohortGroup":
            return createCohortGroup(event.arguments.createGroupRequests, event.identity.username);
        case "getCohortGroupLeaveRequest":
            return getCohortGroupLeaveRequest(event.arguments.group_id, event.identity.username);
        case "leaveRequestApprovedReject":
            return leaveRequestApprovedReject(event.arguments.leaveGroupRequest, event.identity.username);
        case "getBranchIoMetaData":
            return getBranchIoMetaData(event.arguments.url, event.identity.username);
        case "getGroupDetailsForAdmin":
            return getGroupDetailsForAdmin(event.arguments.group_id, event.identity.username)
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
