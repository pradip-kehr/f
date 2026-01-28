import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { AddUserSandBoxRequest } from "../models/user";
import { addUserSandBox, deleteUserToSandBox, getSandBoxStatus, getUserToSandBox, updateSandBoxStatus } from "./createNewUser";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    identity: {
        username: string;
    },
    arguments: {
        addUserSandBoxReq: AddUserSandBoxRequest;
        user_id?: string;
        page: number;
        pageSize: number;
        view: string;
    };
};

export const handler = async (event: AppSyncEvent) => {
    const username = event.identity.username;
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event?.info?.fieldName) {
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
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
