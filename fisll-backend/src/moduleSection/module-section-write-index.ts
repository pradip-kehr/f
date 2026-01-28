import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { checkAdminAuthorization } from "../helper";
import { CognitoIdentity } from "../models/common";
import { ModuleSectionRequest, ApproveCourseTaskReq } from "../models/moduleSection";
import { approveCourseTask, createModuleSection, deleteModuleSection, updateModuleSection } from "./apis";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        moduleSection: ModuleSectionRequest;
        approveCourseTaskReq: ApproveCourseTaskReq;
    };
    identity: CognitoIdentity,
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "createModuleSection":
            return createModuleSection(event.arguments.moduleSection, event.identity.username);
        case "updateModuleSection":
            return updateModuleSection(event.arguments.moduleSection, event.identity.username);
        case "deleteModuleSection":
            return deleteModuleSection(event.arguments.id, event.identity.username);
        case "approveCourseTask":
            return approveCourseTask(event.arguments.approveCourseTaskReq, event.identity.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
