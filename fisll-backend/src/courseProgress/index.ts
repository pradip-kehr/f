import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { GetCourseRequest } from "../models/course";
import { updateSectionProgress } from "./courseprogress";
import { SectionProgressReq } from "./courseProgressType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    },
    arguments: {
        course_id: string;
        sectionProgressReq: SectionProgressReq;
        getCoursesReq: GetCourseRequest;
    },
    identity: CognitoIdentity,
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    const username = event?.identity?.username || "04685498-10e1-70b6-871d-5c567793dc3e";
    if (event?.source === 'aws.events') {
        console.info('GameProgressLambda Warmed up!');
        return 'GameProgress Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "updateSectionProgress":
            return updateSectionProgress(event.arguments.sectionProgressReq, username);
        // case "getSectionProgressReport":
        //     return getSectionProgressReport(event.arguments.course_id, username);
        // case "getCourseProgressReport":
        //     return getCourseProgressReport(event.arguments.getCoursesReq, username);
        default:
            return `Unable to process request`;
    }
}
