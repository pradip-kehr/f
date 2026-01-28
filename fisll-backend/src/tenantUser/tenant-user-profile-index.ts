import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { checkValidDisplayname, getProfileImageUploadStatus, getSuggestionUsers, updateFCMToken, uploadUserProfileImage } from "./createNewUser";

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
        display_name: string;
        id: string;
        fcm_token: string;
    };
};

export const handler = async (event: AppSyncEvent) => {
    const username = event.identity.username;
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event?.info?.fieldName) {
        case "uploadUserProfileImage":
            return uploadUserProfileImage(event.arguments.uploadUserProfileImageReq);
        case "checkValidDisplayname":
            return checkValidDisplayname(event.arguments.display_name, username);
        case "getProfileImageUploadStatus":
            return getProfileImageUploadStatus(event.arguments.id, username);
        case "updateFCMToken":
            return updateFCMToken(username, event.arguments.fcm_token);
        case "getSuggestionUsers":
            return getSuggestionUsers(username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
