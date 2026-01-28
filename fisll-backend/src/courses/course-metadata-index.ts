import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { checkAdminAuthorization } from "../helper";
import { CognitoIdentity } from "../models/common";
import { GetCourseSubscribers } from "../models/course";
import { GetTitleRequest } from "../models/title";
import { getAllTitles } from "../titles/titlesApis";
import { getCategoryList, getCourseSubscribers, getCourseCompletionMessage } from "./coursesApis";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        getCourseSubscribersReq: GetCourseSubscribers;
        getTitleReq: GetTitleRequest;
        getCourseCompletionMessageReq: {
            course_id: string
        };
    };
    identity: CognitoIdentity;
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('CourseMetadataLambda Warmed up!');
        return 'Course Metadata Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "getCategoryList":
            return getCategoryList(event?.identity?.username);
        case "getCourseSubscribers":
            return getCourseSubscribers(event.arguments.getCourseSubscribersReq, event?.identity?.username);
        case "getAllTitles":
            return getAllTitles(event?.identity?.username);
        case "getCourseCompletionMessage":
            return getCourseCompletionMessage(event.arguments.getCourseCompletionMessageReq, event?.identity?.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
