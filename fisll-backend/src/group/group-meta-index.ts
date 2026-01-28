import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { deleteConversationMessages, getGroupCount, getGroupReports, joinGroup, leaveGroup, reportGroupOrUser, toggleFavouriteGroup, toggleMuteGroup, uploadGroupProfileImage } from "./groupAPI";
import { AddRemoveGroupMemberRequest, createGroupRequests, createJournalReq, deleteConversationMessagesRequest, getGroupReportsRequest, getGroupsListRequest, getJournalsRequest, leaveGroupRequest, member, promoteToAdminRequest, reportGroupRequest, updateGroupRequest } from "./groupsType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        deleteConversationMessagesRequest: deleteConversationMessagesRequest
        reportGroupRequest: reportGroupRequest
        getGroupReportsRequest: getGroupReportsRequest
        group_id: string
        uploadGroupImageReq: { group_id: string, file_type: string, hash: string }


        leaveGroupRequest: leaveGroupRequest
        
        createGroupRequests: createGroupRequests
        
        journal_id: string
        file_type: string
        members: member[]
        addRemoveGroupMemberRequest: AddRemoveGroupMemberRequest
        updateGroupRequest: updateGroupRequest
        promoteToAdminRequest: promoteToAdminRequest
        getGroupsListRequest: getGroupsListRequest
        
        
        url: string
        
        createJournalRequest: createJournalReq
        getJournalsRequest: getJournalsRequest
        uploadJournalMediaReq: { file_type: string, hash: string }
    };
    source?: string;
    identity: CognitoIdentity
};
export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.log('Groups Meta Lambda Warmed up!');
        return 'Groups Meta Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "deleteConversationsMessages":
            return deleteConversationMessages(event.arguments.deleteConversationMessagesRequest, event.identity.username);
        case "getGroupCount":
            return getGroupCount(event.identity.username);
        case "reportGroupOrUser":
            return reportGroupOrUser(event.arguments.reportGroupRequest, event.identity.username);
        case "getGroupReports":
            return getGroupReports(event.arguments.getGroupReportsRequest, event.identity.username);
        case "leaveGroup":
            return leaveGroup(event.arguments.group_id, event.identity.username);
        case "joinGroup":
            return joinGroup(event.arguments.group_id, event.identity.username);
        case "uploadGroupProfileImage":
            return uploadGroupProfileImage(event.arguments.uploadGroupImageReq, event.identity.username);
        case "toggleMuteGroup":
            return toggleMuteGroup(event.arguments.group_id, event.identity.username);
        case "toggleFavouriteGroup":
            return toggleFavouriteGroup(event.arguments.group_id, event.identity.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
