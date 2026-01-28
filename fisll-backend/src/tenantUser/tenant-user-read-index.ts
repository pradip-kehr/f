import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { getAllUserList, getTenantUser, getUserDetails, getUserList, getUserLogs } from "./createNewUser";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    identity: {
        username: string;
    },
    arguments: {
        page: number;
        pageSize: number;
        is_deleted: boolean;
        search?: string;
        username: string;
        sort_by?: string;
        sort_order?: string;
    };
};

export const handler = async (event: AppSyncEvent) => {
    const username = event?.identity?.username;
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event?.info?.fieldName) {
        case "getTenantUser":
            return getTenantUser(event.arguments.page, event.arguments.pageSize, event.arguments.is_deleted, event.arguments.search, username);
        case "getUserList":
            return getUserList(username, event.arguments.page, event.arguments.pageSize, event.arguments.is_deleted, event.arguments.search, event.arguments.sort_by, event.arguments.sort_order);
        case "getUserDetails":
            return getUserDetails(event.arguments.username);
        case "getUserLogs":
            return getUserLogs(event.arguments.username);
        case "getAllUserList":
            return getAllUserList(username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
