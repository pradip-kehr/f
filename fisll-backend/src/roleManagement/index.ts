import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { getInstructorData, getRoleModulesList, getRoles } from "./roleManagementAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        is_deleted?: boolean;
        search?: string;
    };
    identity: CognitoIdentity;
};

export const handler = async (event: AppSyncEvent) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "getRoles":
            return await getRoles(event.identity.username, event.arguments.is_deleted, event.arguments.search);
        case "getRoleModulesList":
            return await getRoleModulesList(event.identity.username);
        case "getInstructorData":
            return await getInstructorData(event.identity.username);
        default:
            return event.info.fieldName;
    }
};
