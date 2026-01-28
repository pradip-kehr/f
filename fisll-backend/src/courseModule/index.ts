import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { CourseModuleRequest, GetCourseModuleRequest } from "../models/courseModules";
import { CourseModuleReviewType, GetCourseModuleReviewRequest } from "../models/moduleSection";
import { getCourseModuleById, getCourseModuleReview, getCourseModules, getCourseModulesWithSections } from "./apis";
//
type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        courseId: string;
        getCourseModules: GetCourseModuleRequest;
        courseModule: CourseModuleRequest;
        page: number;
        pageSize: number;
        search: string;
        courseModuleReview: CourseModuleReviewType;
        getCourseModuleReview: GetCourseModuleReviewRequest;
    };
    identity: CognitoIdentity,
    source?: string;
};
export const handler = async (event: AppSyncEvent) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "getCourseModules":
            return getCourseModules(event.arguments.getCourseModules, event.identity.username);
        case "getCourseModuleById":
            return getCourseModuleById(event.arguments.id, event.identity.username);
        case "getCourseModulesWithSections":
            return getCourseModulesWithSections(event.arguments.courseId, event.identity.username);
        case "getCourseModuleReview":
            return getCourseModuleReview(event.arguments.getCourseModuleReview, event.identity.username);
        default:
            return `Unable to process request`;
    }
};
