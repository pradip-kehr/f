import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { checkAdminAuthorization } from "../helper";
import { CognitoIdentity } from "../models/common";
import { saveGameShareCountReq } from "../models/course";
import { uploadCourseImages, updateRequiredCoursesAdmin, sendNotificationForCourseMeeting, uploadCourseIntroVideo, saveGameShareCount } from "./coursesApis";
import { UpdateRequiredCoursesAdminRequest, uploadCourseImageReqest, UploadCourseVideoReq } from "./coursesType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        uploadCourseImageReq: uploadCourseImageReqest;
        updateRequiredCoursesAdminReq: UpdateRequiredCoursesAdminRequest[];
        section_id: string;
        uploadCourseVideoReq: UploadCourseVideoReq;
        saveGameShareCountReq: saveGameShareCountReq;
    };
    identity: CognitoIdentity;
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('CourseAdminWriteLambda Warmed up!');
        return 'Course Admin Write Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "uploadCourseImages":
            return uploadCourseImages(event.arguments.uploadCourseImageReq, event?.identity?.username);
        case "uploadCourseIntroVideo":
            return uploadCourseIntroVideo(event.arguments.uploadCourseVideoReq, event?.identity?.username);
        case "updateRequiredCoursesAdmin":
            return updateRequiredCoursesAdmin(event.arguments.updateRequiredCoursesAdminReq, event?.identity?.username);
        case "sendNotificationForCourseMeeting":
            return sendNotificationForCourseMeeting(event.arguments.id, event.arguments.section_id, event?.identity?.username);
        case "saveGameShareCount":
            return saveGameShareCount(event.arguments.saveGameShareCountReq, event?.identity?.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
