import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { createCategory, deleteCategory, getCategoryAdminList, updateCategory } from "./categoryAPI";
import { createCategoryRequest, updateCategoryRequest } from "./type";

type AppSyncEvent = {
    info: {
        fieldName: string;
    },
    arguments: {
        id: string;
        createCategoryReq: createCategoryRequest;
        updateCategoryReq: updateCategoryRequest;
        page: number;
        pageSize: number;
        search: string;
    },
    identity: CognitoIdentity,
    source?: string;
}

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('CategoryServiceLambda Warmed up!');
        return 'CategoryService Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    const username = event.identity.username;
    switch (event.info.fieldName) {
        case "createCategory":
            return createCategory(event.arguments.createCategoryReq, username);
        case "updateCategory":
            return updateCategory(event.arguments.updateCategoryReq, username);
        case "deleteCategory":
            return deleteCategory(event.arguments.id, username);
        case "getCategoryAdminList":
            return getCategoryAdminList(event.arguments.page, event.arguments.pageSize, event.arguments.search, username);
        default:
            return null
    }
}
