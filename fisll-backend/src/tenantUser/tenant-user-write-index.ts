import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { TenantUserRequest, UserRequest } from "../models/user";
import { converUserIntoPII, createTenantUser, createUser, deleteTenantUser, recoverTenantUser, updateTenantUser } from "./createNewUser";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    identity: {
        username: string;
    },
    arguments: {
        userReq: UserRequest;
        tenantUserReq: TenantUserRequest;
        id: string;
    };
};

export const handler = async (event: AppSyncEvent) => {
    console.log("tenant-write-user event==========+++++", event);
    const sequelize = await getSequelize();
    initDb(sequelize);
    const username = event.identity.username;
    switch (event?.info?.fieldName) {
        case "createUser":
            return createUser(event.arguments.userReq, username);
        case "createTenantUser":
            return createTenantUser(event.arguments.tenantUserReq, username);
        case "updateTenantUser":
            return updateTenantUser(event.arguments.tenantUserReq, username);
        case "deleteTenantUser":
            return deleteTenantUser(event.arguments.id, username);
        case "recoverTenantUser":
            return recoverTenantUser(event.arguments.id, username);
        case "converUserIntoPII":
            return converUserIntoPII();
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
