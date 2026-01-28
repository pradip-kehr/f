import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import {
    addSystemSettingsLevelRequest,
    getSystemSettingsLevelsRequest,
    updateSystemSettingsLevelRequest,
} from "../models/systemSettings";
import {
    addSystemSettingsLevel,
    deleteSystemSettingsLevel,
    getSystemSettingsLevels,
    updateSystemSettingsLevel,
    uploadSystemSettingsImages,
} from "./systemSettingsLevelManagementAPI";

type AppSyncEvent = {
    request: {
        headers: {
            authorization: string;
        };
    };
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        addSystemSettingsLevelRequest: addSystemSettingsLevelRequest;
        getSystemSettingsLevelsRequest: getSystemSettingsLevelsRequest;
        updateSystemSettingsLevelRequest: updateSystemSettingsLevelRequest;
        page: number;
        pageSize: number;
        search: string;
        type: string;
        file_extension: string;
        upaloadBageImageRequest: { file_extension: string, hash: string };
    };
    identity: CognitoIdentity;
    source: string;
};

exports.handler = async (event: AppSyncEvent) => {
    console.info("User Subscription Event", event);

    if (event?.source === 'aws.events') {
        console.info('System Setting Lambda Warmed up!');
        return 'System Setting Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "addSystemSettingsLevel":
            return await addSystemSettingsLevel( event.arguments.addSystemSettingsLevelRequest, event?.identity?.username );
        case "getSystemSettingsLevels":
            return await getSystemSettingsLevels( event.arguments.page, event.arguments.pageSize, event.arguments.search, event.arguments.type, event?.identity?.username );
        case "updateSystemSettingsLevels":
            return await updateSystemSettingsLevel( event.arguments.updateSystemSettingsLevelRequest, event?.identity?.username );
        case "deleteSystemSettingsLevels":
            return await deleteSystemSettingsLevel( event.arguments.id, event.arguments.type, event?.identity?.username );
        case "uploadSystemSettingsImages":
            return await uploadSystemSettingsImages(event.arguments.upaloadBageImageRequest, event?.identity?.username);
        default:
            throw new Error(`Unknown field: ${event.info.fieldName}`);
    }
};
