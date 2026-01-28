// import { CourseTasks, ModuleSections } from "../../models";
import { CourseTasks } from "../../db/models/CourseTasks";
import { ModuleSections } from "../../db/models/ModuleSections";
import { STATUS } from "../comman/constance";
import { updateSectionProgress } from "../courseProgress/courseprogress";

export const updateCourseTask = async ({ inputKey, valid_content_status, comment, status, exrtaField }: { inputKey: string, valid_content_status: string, comment: string, status?: string, exrtaField?: { [key: string]: any } }) => {
    try {
        console.info("updateCourseTask request", inputKey, valid_content_status, comment, exrtaField);
        let section;
        let courseTask;
        let auto_approve_task = false;
        courseTask = await CourseTasks.findOne({ where: { source: inputKey } });
        if (courseTask) {
            section = await ModuleSections.findOne({ where: { id: courseTask.section_id } });
            console.info("updateCourseTask section", section);
            auto_approve_task = !!section?.auto_approve_task;
        }
        const updatedCourseTask = await CourseTasks.update({
            status: (auto_approve_task && valid_content_status === STATUS.approved.value) ? STATUS.approved.value : (status || STATUS.in_review.value),
            auto_approved: auto_approve_task,
            comment: auto_approve_task ? "This task is auto approved" : comment,
            updatedAt: new Date(),
            source: STATUS.rejected.value === valid_content_status ? null : inputKey,
            ...(exrtaField || {})
        }, {
            where: { source: inputKey }
        });
        console.info("updatedCourseTask sucess", updatedCourseTask, inputKey);
        if (section) {
            const userSectionTask = await CourseTasks.count({
                where: {
                    section_id: section.id,
                    status: STATUS.approved.value,
                    user_id: courseTask?.user_id
                },
            });
            if (section?.task_count && userSectionTask >= section?.task_count) {
                const sectionProgress = await updateSectionProgress({ section_id: section.id, user_id: courseTask?.user_id, progress: 100 });
            }
        }
    } catch (error) {
        console.error("game task Error in updateCourseTask:", error);
        return;
    }
}

export const getTask = async ({ inputKey }: { inputKey: string }) => {
    try {
        const courseTask = await CourseTasks.findOne({ where: { source: inputKey } });
        return courseTask;
    } catch (error) {
        console.error("game task Error in getTask:", error);
        return null;
    }
}
