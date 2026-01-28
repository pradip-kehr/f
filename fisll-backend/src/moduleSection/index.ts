import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { ModuleSectionRequest, SectionTasksDataRequest, GetModuleSectionRequest, UploadDocumentSignedUrlArgType, ApproveCourseTaskReq, AllCourseSubmittedTasksRequest, TaskSectionsRequest } from "../models/moduleSection";
import { generateUploadDocumentSignedUrl, getAllCourseSubmittedTasksData, getModuleSectionById, getModuleSections, getSectionWithModuleAndCourseData, getTaskSections, getUserWithSectionTask } from "./apis";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        section_id: string;
        courseId: string;
        getModuleSections: GetModuleSectionRequest;
        moduleSection: ModuleSectionRequest;
        uploadDocSignArgs: UploadDocumentSignedUrlArgType;
        sectionTasksDataRequest: SectionTasksDataRequest;
        approveCourseTaskReq: ApproveCourseTaskReq;
        allCourseSubmittedTasksRequest: AllCourseSubmittedTasksRequest
        taskSectionsRequest: TaskSectionsRequest;
    };
    identity: CognitoIdentity,
    source?: string;
};
export const handler = async (event: AppSyncEvent) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "getModuleSections":
            return getModuleSections(event.arguments.getModuleSections, event.identity.username);
        case "getModuleSectionById":
            return getModuleSectionById(event.arguments.id, event.identity.username);
        case "generateUploadDocumentSignedUrl":
            return generateUploadDocumentSignedUrl(event.arguments.uploadDocSignArgs, event.identity.username);
        case "getUserWithSectionTask":
            return getUserWithSectionTask(event.arguments.sectionTasksDataRequest, event.identity.username);
        case "getSectionWithModuleAndCourseData":
            return getSectionWithModuleAndCourseData(event.arguments.section_id, event.arguments.courseId, event.identity.username);
        case "getAllCourseSubmittedTasksData":
            return getAllCourseSubmittedTasksData(event.arguments.allCourseSubmittedTasksRequest, event.identity.username);
        case "getTaskSections":
            return getTaskSections(event.arguments.taskSectionsRequest, event.identity.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
