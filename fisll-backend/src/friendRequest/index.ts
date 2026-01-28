import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { blockFriendRequest, getBlockUserRequest, getFriendRequest, SendFrendRequest } from "../models/friendRequest";
import { blockFriend, getBlockedUsers, getFriendList, getPendingFriendRequest, getSendFriendRequest, getUserProfileAPI, searchFriendsList, sendFriendRequest, unblockFriend, unFriend, updateFriendRequest } from "./friendRequestAPI";
type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    identity: {
        username: string;
    },
    arguments: {
        friendRequest: SendFrendRequest;
        id: string;
        user_id: string;
        unfriend_user_id: string;
        blocked_user_id: string;
        status: string;
        getFriendReq: getFriendRequest;
        page: number;
        pageSize: number;
        search?: string;
        blockUser: blockFriendRequest
        getBlockUserReq: getBlockUserRequest
    };
    source?: string;
};
export const handler = async (event: AppSyncEvent) => {
    const username = event?.identity?.username || "";
    if (event?.source === 'aws.events') {
        console.info('Warm-up event, skipping actual logic');
        return 'Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "sendFriendRequest":
            return sendFriendRequest(event.arguments.friendRequest, username);
        case "getPendingFriendRequest":
            return getPendingFriendRequest(event.arguments.getFriendReq, username);
        case "getSendFriendRequest":
            return getSendFriendRequest(event.arguments.getFriendReq, username);
        case "updateFriendRequest":
            return updateFriendRequest(event.arguments.id, event.arguments.status, username);
        case "getFriendList":
            return getFriendList(event.arguments.getFriendReq, username);
        case "searchFriends":
            return searchFriendsList(event.arguments.page, event.arguments.pageSize, event.arguments.search, username);
            
        
        case "getUserProfile":
            return getUserProfileAPI(event.arguments.user_id, username);
        case "unFriend":
            return unFriend(event.arguments.user_id, event.arguments.unfriend_user_id, username);
        case "blockFriend":
            return blockFriend(event.arguments.blockUser, username);
        case "unblockFriend":
            return unblockFriend(event.arguments.blockUser, username);
        case "getBlockedUsers":
            return getBlockedUsers(event.arguments.getBlockUserReq, username);
        
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
