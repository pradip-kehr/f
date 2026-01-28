import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { AddUserSandBoxRequest, TenantUserRequest, UserRequest } from "../models/user";
import { addUserSandBox, checkValidDisplayname, createTenantUser, createUser, deleteTenantUser, deleteUserToSandBox, generateRefferalCode, getAgoraChatUsers, getAgoraGroupAndChat, getAllUserList, getAudioFiles, getCurrentUserBadges, getCurrentUserLevelDetails, getCurrentUserSubTitles, getCurrentUserXps, getProfileImageUploadStatus, getSandBoxStatus, getSuggestionUsers, getTenantUser, getUserAchievementsFromAdmin, getUserChatToken, getUserCoursesTimeLine, getUserDetails, getUserList, getUserLogs, getuserReferrals, getUserToSandBox, getUserViewReelsList, getUserXpPointsHistory, getUserXpPointsHistoryAdmin, recoverTenantUser, sendNotifications, updateFCMToken, updateSandBoxStatus, updateTenantUser, uploadUserProfileImage } from "./createNewUser";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    identity: {
        username: string;
    },
    arguments: {
        uploadUserProfileImageReq: {
            username: string;
            file_type: string;
            hash: string;
        };
        userReq: UserRequest;
        tenantUserReq: TenantUserRequest;
        page: number;
        pageSize: number;
        id: string;
        is_deleted: boolean;
        username: string;
        file_type: string;
        hash: string
        search?: string;
        sort_by?: string;
        sort_order?: string;
        display_name: string;
        fcm_token: string;
        hashtags?: string;
        user_id?: string;
        type?: string;
        addUserSandBoxReq: AddUserSandBoxRequest
        view: string
        user_ids: string[]
        sendNotificationRequest: {
            userIds: string[];
            title: string;
            body: string;
            extra: string;
        },
        getAgoraGroupAndChatRequest: {
            list: {
                id: string;
                type: "GROUP" | "CHAT"
            }[]
        },
    };
    source?: string;
};

exports.handler = async (event: AppSyncEvent) => {
    console.info("tenant-user-write-index event +++++++++", event);
    console.info("fieldNamefieldNamefieldName", event.info.fieldName);
    if (event?.source === 'aws.events') {
        console.info('TenantUserLambda Warmed up!');
        return 'TenantUser Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    const username = event?.identity?.username;
    switch (event?.info?.fieldName) {
        case "createUser":
            return createUser(event.arguments.userReq, username);
        case "createTenantUser":
            return createTenantUser(event.arguments.tenantUserReq, username);
        case "updateTenantUser":
            return updateTenantUser(event.arguments.tenantUserReq, username);
        case "getTenantUser":
            return getTenantUser(event.arguments.page, event.arguments.pageSize, event.arguments.is_deleted, event.arguments.search, username);
        case "deleteTenantUser":
            return deleteTenantUser(event.arguments.id, username);
        case "recoverTenantUser":
            return recoverTenantUser(event.arguments.id, username);
        case "getUserDetails":
            return getUserDetails(event.arguments.username);
        case "getUserLogs":
            return getUserLogs(event.arguments.username);
        case "uploadUserProfileImage":
            return uploadUserProfileImage(event.arguments.uploadUserProfileImageReq);
        case "getUserList":
            return getUserList(username, event.arguments.page, event.arguments.pageSize, event.arguments.is_deleted, event.arguments.search, event.arguments.sort_by, event.arguments.sort_order);
        case "checkValidDisplayname":
            return checkValidDisplayname(event.arguments.display_name, username);
        case "getProfileImageUploadStatus":
            return getProfileImageUploadStatus(event.arguments.id, username);
        case "updateFCMToken":
            return updateFCMToken(username, event.arguments.fcm_token);
        case "getSuggestionUsers":
            return getSuggestionUsers(username);
        case "generateRefferalCode":
            return generateRefferalCode(username);
        case "getuserReferrals":
            return getuserReferrals(username, event.arguments.page, event.arguments.pageSize);
        case "getUserXpPointsHistory":
            return getUserXpPointsHistory(username, event.arguments.page, event.arguments.pageSize);
        case "getUserXpPointsHistoryAdmin":
            return getUserXpPointsHistoryAdmin(event.arguments.id, event.arguments.page, event.arguments.pageSize, username);
        case "getUserActivity":
            return getUserCoursesTimeLine(username);
        case "getUserViewReelsList":
            return getUserViewReelsList(event.arguments.id, event.arguments.page, event.arguments.pageSize, username);
        case "getCurrentUserLevelDetails":
            return getCurrentUserLevelDetails(username, event.arguments.user_id);
        case "getCurrentUserBadges":
            return getCurrentUserBadges(username, event.arguments.user_id);
        case "getCurrentUserXps":
            return getCurrentUserXps(username);
        case "getAudioFiles":
            return getAudioFiles(username);
        case "getCurrentUserSubTitles":
            return getCurrentUserSubTitles(username);
        case "getAllUserList":
            return getAllUserList(username);
        case "addUserSandBox":
            return addUserSandBox(event.arguments.addUserSandBoxReq, username);
        case "deleteUserToSandBox":
            return deleteUserToSandBox(username, event.arguments.user_id);
        case "getUserToSandBox":
            return getUserToSandBox(event.arguments.page, event.arguments.pageSize, username);
        case "updateSandBoxStatus":
            return updateSandBoxStatus(event.arguments.view, username);
        case "getSandBoxStatus":
            return getSandBoxStatus(username);
        case "getUserChatToken":
            return getUserChatToken(username);
        case "getAgoraChatUsers":
            return getAgoraChatUsers(event.arguments.user_ids, username);
        case "getUserAchievementsFromAdmin":
            return getUserAchievementsFromAdmin(event.arguments.user_id!, event.arguments.type!, username);
        case "sendNotifications":
            return sendNotifications(event.arguments.sendNotificationRequest, username);
        case "getAgoraGroupAndChat":
            return getAgoraGroupAndChat(event.arguments.getAgoraGroupAndChatRequest, event.identity.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
