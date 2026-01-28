import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { RolesRequest } from "../models/roles";
import { createRole, deleteRole, recoverRole, updateRole } from "./roleManagementAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        roleId: string;
        roleReq: RolesRequest;
    };
    identity: CognitoIdentity;
};

export const handler = async (event: AppSyncEvent) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "createRole":
            return await createRole(event.arguments.roleReq, event.identity.username);
        case "updateRole":
            return await updateRole(event.arguments.roleReq, event.identity.username);
        case "deleteRole":
            return await deleteRole(event.arguments.roleId, event.identity.username);
        case "recoverRole":
            return await recoverRole(event.arguments.roleId, event.identity.username);
        default:
            return event.info.fieldName;
    }
};
