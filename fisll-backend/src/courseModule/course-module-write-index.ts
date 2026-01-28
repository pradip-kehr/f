import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { checkAdminAuthorization } from "../helper";
import { CognitoIdentity } from "../models/common";
import { CourseModuleRequest } from "../models/courseModules";
import { createCourseModule, deleteCourseModule, updateCourseModule } from "./apis";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        courseModule: CourseModuleRequest;
    };
    identity: CognitoIdentity,
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "createCourseModule":
            return createCourseModule(event.arguments.courseModule, event.identity.username);
        case "updateCourseModule":
            return updateCourseModule(event.arguments.courseModule, event.identity.username);
        case "deleteCourseModule":
            return deleteCourseModule(event.arguments.id, event.identity.username);
        default:
            return `Unable to process request`;
    }
};
