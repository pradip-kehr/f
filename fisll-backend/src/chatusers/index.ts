import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { ChatUserRequest, getChatUsersRequest } from "../models/chatUsers";
import { CognitoIdentity } from "../models/common";
import { toggleFavouriteChat, toggleMuteChat } from "./chatUsersAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        chatUserReq:ChatUserRequest
        getChatUserReq:getChatUsersRequest
        uploadChatImageReq:{
            chat_id:string
            file_type:string;
            file_extension:string;
        }
        target_user_id: string
       
    };
    identity: CognitoIdentity
    source?: string;
};
export const handler = async (event: AppSyncEvent) => {
    if(event?.source === 'aws.events'){
        console.info('ChatUsersLambda Warmed up!');
        return 'ChatUsers Lambda Warmed up!';
    }

    const sequelize = await getSequelize(); 
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "toggleFavouriteChat":
            return toggleFavouriteChat(event.arguments.target_user_id, event.identity.username)
        case "toggleMuteChat":
            return toggleMuteChat(event.arguments.target_user_id, event.identity.username)
       default:
            return `Unable to process request for fald: ${event.info.fieldName}`;
    }
};
