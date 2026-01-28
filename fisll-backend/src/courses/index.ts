import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { GetCourseAdminRequest, GetCourseRequest, GetCourseSubscribers, GetCourseUserRequest } from "../models/course";
import { GetTitleRequest } from "../models/title";
import { getCourses, getCategoryList, getAllCourses, getCourseById, getRequiredCoursesAdmin, getInCompleteCourseUsers, getStarterCourses, getUserCoursesAdmin, getCourseSubscribers, getCourseCompletionMessage, makeEntryForCourseCompleted, makeStarterTitleEntry } from "./coursesApis";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        page: number;
        pageSize: number;
        search: string;
        getCoursesReq: GetCourseRequest;
        getCourseAdminReq: GetCourseAdminRequest;
        section_id: string;
        getCoursesUserReq: GetCourseUserRequest;
        getCourseSubscribersReq: GetCourseSubscribers;
        getTitleReq: GetTitleRequest;
        getCourseCompletionMessageReq: {
            course_id: string
        };
        user_id: string;
        courseIds: string[];
        starter_title_id: string;
    };
    identity: CognitoIdentity;
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('CoursesLambda Warmed up!');
        return 'Courses Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "getCourses":
            return getCourses(event.arguments.getCoursesReq, event?.identity?.username);
        case "getAllCourses":
            return getAllCourses(event.arguments.getCourseAdminReq, event?.identity?.username);
        case "getCourseById":
            return getCourseById(event.arguments.id, event?.identity?.username);
        case "getRequiredCoursesAdmin":
            return getRequiredCoursesAdmin(event?.identity?.username);
        case "getInCompleteCourseUsers":
            return getInCompleteCourseUsers(event.arguments.id, event.arguments.section_id, event?.identity?.username);
        case "getStarterCourses":
            return getStarterCourses(event.arguments.getCoursesReq, event?.identity?.username);
        case "getUserCoursesAdmin":
            return getUserCoursesAdmin(event.arguments.getCoursesUserReq, event?.identity?.username);
        // case "makeEntryForCourseCompleted":
        //     return makeEntryForCourseCompleted(event.arguments.section_id, event?.identity?.username);
        // case "makeStarterTitleEntry":
        //     return makeStarterTitleEntry(event.arguments.user_id, event.arguments.courseIds, event.arguments.starter_title_id, event?.identity?.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
