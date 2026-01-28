import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { checkAdminAuthorization } from "../helper";
import { CognitoIdentity } from "../models/common";
import { CreateCourseRequest } from "../models/course";
import { createCourse, subscribeCourse, unsubscribeCourse, deleteCourse } from "./coursesApis";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        createCourseReq: CreateCourseRequest;
    };
    identity: CognitoIdentity;
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('CoursesWriteLambda Warmed up!');
        return 'Courses Write Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "createCourse":
            return createCourse(event.arguments.createCourseReq, event?.identity?.username);
        case "subscribeCourse":
            return subscribeCourse(event.arguments.id, event?.identity?.username);
        case "unsubscribeCourse":
            return unsubscribeCourse(event.arguments.id, event?.identity?.username);
        case "deleteCourse":
            return deleteCourse(event.arguments.id, event?.identity?.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
