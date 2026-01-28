import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { checkAdminAuthorization } from "../helper";
import { CognitoIdentity } from "../models/common";
import { CourseModuleReviewType } from "../models/moduleSection";
import { deleteCourseModuleReviewByAdmin, deleteCourseModuleReview, storeCourseModuleReview, updateCourseModuleReview } from "./apis";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        courseModuleReview: CourseModuleReviewType;
    };
    identity: CognitoIdentity,
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "storeCourseModuleReview":
            return storeCourseModuleReview(event.arguments.courseModuleReview, event.identity.username);
        case "updateCourseModuleReview":
            return updateCourseModuleReview(event.arguments.courseModuleReview, event.identity.username);
        case "deleteCourseModuleReview":
            return deleteCourseModuleReview(event.arguments.id, event.identity.username);
        case "deleteCourseModuleReviewByAdmin":
            return deleteCourseModuleReviewByAdmin(event.arguments.id, event.identity.username);
        default:
            return `Unable to process request`;
    }
};
