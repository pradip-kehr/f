import { Op } from "sequelize";
// import { CourseModules, Courses, CourseTasks, ModuleSections, ReferralEvidence, SectionProgress, Users } from "../../models";
import { CourseModules } from "../../db/models/CourseModules";
import { Courses } from "../../db/models/Courses";
import { CourseTasks } from "../../db/models/CourseTasks";
import { ModuleSections } from "../../db/models/ModuleSections";
import { ReferralEvidence } from "../../db/models/ReferralEvidence";
import { SectionProgress } from "../../db/models/SectionProgress";
import { Users } from "../../db/models/Users";
import { CONTENT_WITHOUT_SOURCE, STATUS } from "../comman/constance";
import { updateSectionProgress } from "../courseProgress/courseprogress";
import { PutSignedUrlFunction } from "../helper";
import { COURSE_STATUS } from "../models/course";
import { getSectionTasksRequest, STARTER_LEVEL, submitCourseTaskRequest, submitReferralEvidenceRequest, uploadCourseTaskFileTypes, uploadCourseTaskFromUserRequest } from "./starterType";
import { addCustomLog } from "../helper/addCustomeLog";

export const checkStarterProgram = async (username: string) => {
    console.info("checkStarterProgram username", username);
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        const checkCourse = await Courses.findAll({
            where: { level: STARTER_LEVEL.member, is_active: COURSE_STATUS.active },
            attributes: ['id', 'title', 'is_active', 'required_order'],
            include: [
                {
                    model: CourseModules,
                    as: 'course_modules',
                    required: false,
                    where: { status: COURSE_STATUS.active },
                    attributes: ['id', 'title', 'status', 'min_required_sections'],
                    include: [
                        {
                            model: ModuleSections,
                            as: 'moduleSections',
                            required: false,
                            where: { status: COURSE_STATUS.active },
                            attributes: ['id', 'title', 'status'],
                            include: [{
                                model: SectionProgress,
                                as: 'sectionProgresses',
                                where: { user_id: user.id },
                                required: false,
                                attributes: ['id', 'is_completed', 'progress']
                            }]
                        },
                    ],
                },
            ],
            order: [["required_order", "ASC"]],
        });
        console.info("checkCourse", JSON.stringify(checkCourse));
        const courseData = checkCourse.map((course: any) => {
            const courseJson = course.toJSON();
            // --- Loop through modules ---
            const courseModules = courseJson.course_modules.map((module: any) => {
                const sections = module?.moduleSections?.map((section: any) => {
                    const is_completed = section.sectionProgresses && section.sectionProgresses.length > 0 && section.sectionProgresses[0].is_completed;
                    const progress = section.sectionProgresses && section.sectionProgresses.length > 0 && section.sectionProgresses[0].progress || 0;
                    return {
                        ...section,
                        is_completed,
                        progress,
                        module_status: is_completed ? "completed" : "pending",
                    };
                }) || [];

                const totalSections = sections.length;

                let completedSections = sections.filter((s: any) => s.is_completed).length;
                if ((module?.min_required_sections && (module?.min_required_sections || 0) <= completedSections)) {
                    completedSections = sections.length
                }
                const pendingSections = (module?.min_required_sections || totalSections) - completedSections;
                const completionRatio = totalSections > 0 ? Math.round((completedSections / (module?.min_required_sections || totalSections)) * 100) : 0;

                let module_status = "not_started";
                if (completionRatio === 100) module_status = "completed";
                else if (completionRatio > 0) module_status = "in_progress";
                return {
                    ...module,
                    moduleSections: sections,
                    totalSections,
                    completedSections,
                    pendingSections,
                    completionRatio,
                    module_status,
                };
            });

            // --- Course-level calculations ---
            const totalCourseSections = courseModules.reduce(
                (sum: number, mod: any) => sum + mod.totalSections,
                0
            );

            const totalCompletedCourseSections = courseModules.reduce(
                (sum: number, mod: any) => sum + mod.completedSections,
                0
            );

            const totalPendingCourseSections = totalCourseSections - totalCompletedCourseSections;

            const courseCompletionRatio =
                totalCourseSections > 0
                    ? Math.round((totalCompletedCourseSections / totalCourseSections) * 100)
                    : 0;

            // --- Course status ---
            let course_status = "not_started";
            if (courseCompletionRatio === 100) course_status = "completed";
            else if (courseCompletionRatio > 0) course_status = "in_progress";

            return {
                ...courseJson,
                course_modules: courseModules,
                totalCourseSections,
                totalCompletedCourseSections,
                totalPendingCourseSections,
                courseCompletionRatio,
                course_status: course_status,
            };
        });

        // --- Final Global Status across all courses ---
        let finalStatus = "not_started";
        const totalCourses = courseData.length;
        const completedCourses = courseData.filter(c => c.course_status === "completed").length;
        const startedCourses = courseData.filter(c => c.course_status !== "not_started").length;
        const totalProgress = courseData.reduce((sum, course) => sum + course.courseCompletionRatio, 0) / courseData.length;
        if (completedCourses === totalCourses && totalCourses > 0) {
            finalStatus = "all_completed";
        } else if (startedCourses > 0) {
            finalStatus = "in_progress";
        }
        // --- Short message for user ---
        let finalMessage = "";
        switch (finalStatus) {
            case "not_started":
                finalMessage = "Welcome to FISLL! Start your first game today and begin your journey of growth. Complete games to unlock more content and earn XP!";
                break;
            case "in_progress":
                finalMessage = "Great work on your FISLL journey! Keep completing modules to unlock more games and earn extra XP.";
                break;
            case "all_completed":
                finalMessage = "Congratulations! You’ve completed all your FISLL games. You’ve earned XP and unlocked your full learning path!";
                break;
        }
        console.info("gameData", JSON.stringify(courseData));
        return {
            success: true,
            message: finalMessage,
            progress_status: finalStatus,
            progress: totalProgress,
            // data: courseData,                        
        }

    } catch (error) {
        console.error("checkStarterProgram Error", error);
        const customLogData = {
            service_type: "starter_programs",
            type: "check_starter_program_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to check starter program",
        };
    }

}

export const generateCourseTaskDocumentSignedUrl = async (uploadCourseTaskSignedURLReq: uploadCourseTaskFromUserRequest, username: string, path_suffix: string = 'course_task') => {
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        const { file_type, content_type, hash } = uploadCourseTaskSignedURLReq;
        let signedUrl = '';
        const key = `${path_suffix}/${Date.now()}-${user.id}.${file_type}`;
        if (uploadCourseTaskFileTypes.includes(file_type)) {
            signedUrl = await PutSignedUrlFunction({
                Bucket: process.env.FISLL_VIDEO_BUCKET!,
                Key: key,
                Expires: 3600,
                ContentType: content_type, // `video/${file_type}`,
                ContentMD5: hash
            });
        } else {
            signedUrl = await PutSignedUrlFunction({
                Bucket: process.env.FISLL_STREAMING_BUCKET!,
                Key: key,
                Expires: 3600,
                ContentType: content_type, // `video/${file_type}`,
                ContentMD5: hash
            });
        }
        return { signedUrl: signedUrl, file_path: key, message: "Signed url generated successfully" };
    } catch (error) {
        console.error("generateUploadDocumentSignedUrl:error", error);
        const customLogData = {
            service_type: "starter_programs",
            type: "generate_upload_document_signed_url_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { signedUrl: "", file_path: "", message: "Unable to generate signed url" };
    }
}

export const submitCourseTaskFromUser = async (submitCourseTaskFromUserReq: submitCourseTaskRequest, username: string) => {
    try {
        const { course_id, module_id, section_id, content_file_type, source, tags } = submitCourseTaskFromUserReq;
        const userData = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        if (!course_id || !module_id || !section_id || !content_file_type || !source) {
            return {
                success: false,
                message: "Missing required fields",
            };
        }
        const section = await ModuleSections.findOne({ where: { id: section_id }, attributes: ['id', 'auto_approve_task'] });
        if (!section) {
            return {
                success: false,
                message: "Section not found",
            };
        }
        let status = STATUS.in_review.value;
        if (['video', 'image'].includes(content_file_type)) {
            status = STATUS.processing.value;
        } else if (section.auto_approve_task) {
            status = STATUS.approved.value;
        }
        const courseTask = await CourseTasks.create({
            course_id: course_id,
            module_id: module_id,
            section_id: section_id,
            user_id: user.id,
            content_file_type: content_file_type,
            source: source,
            status: status,
            ...(tags && { tags: tags }),

        });
        if (status === STATUS.approved.value) {
            const sectionProgress = await updateSectionProgress({ section_id: section?.id, user_id: user.id, progress: 100 });
            console.info("submitGameTaskFromUser progress", sectionProgress);
        }
        return {
            success: true,
            message: "Game task submitted successfully",
        };
    } catch (error) {
        console.error("submitCourseTaskFromUser Error", error);
        const customLogData = {
            service_type: "starter_programs",
            type: "submit_course_task_from_user_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to submit game task",
        };
    }
}

export const getSectionTasks = async (getSectionTasksReq: getSectionTasksRequest, username: string) => {
    try {
        const { section_id } = getSectionTasksReq;
        const userData = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        const sectionTasks = await CourseTasks.findAll(
            {
                where:
                {
                    section_id: section_id, user_id: user.id,
                    status: { [Op.ne]: STATUS.rejected.value }
                },
                order: [['createdAt', 'ASC']],
            },
        );
        sectionTasks.forEach((sectionTask: any) => {
            if (!CONTENT_WITHOUT_SOURCE.includes(sectionTask.type)) {
                sectionTask.source = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${sectionTask.source}`;
                sectionTask.thumbnail = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${sectionTask.thumbnail}`;
            }
        });
        return {
            success: true,
            message: "Section tasks fetched successfully",
            data: sectionTasks
        };
    } catch (error) {
        console.error("getSectionTasks Error", error);
        const customLogData = {
            service_type: "starter_programs",
            type: "get_section_tasks_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to fetch section tasks",
        };
    }
}

export const generateReferralEvidenceDocumentSignedUrl = async (uploadReferralEvidenceSignedURLReq: uploadCourseTaskFromUserRequest, username: string) => {
    const data = await generateCourseTaskDocumentSignedUrl(uploadReferralEvidenceSignedURLReq, username, 'referral_evidence');
    return data;
    // try {
    //     const { file_type, content_type } = uploadReferralEvidenceSignedURLReq;
    //     const key = `referral_evidence/${Date.now()}-${username}.${file_type}`;
    //     let signedUrl = await PutSignedUrlFunction({
    //         Bucket: process.env.FISLL_STREAMING_BUCKET!,
    //         Key: key,
    //         Expires: 3600,
    //         ContentType: content_type, // `video/${file_type}`,
    //     });
    //     console.log("generateReferralEvidenceDocumentSignedUrl:", uploadReferralEvidenceSignedURLReq, signedUrl, process.env.FISLL_VIDEO_BUCKET, process.env.FISLL_STREAMING_BUCKET);
    //     return { signedUrl: signedUrl, file_path: key, message: "Signed url generated successfully" };
    // } catch (error) {
    //     console.error("generateReferralEvidenceDocumentSignedUrl:error", uploadReferralEvidenceSignedURLReq, error);
    //     return { signedUrl: "", file_path: "", message: "Unable to generate signed url" };
    // }
}

export const submitReferralEvidence = async (submitReferralEvidenceReq: submitReferralEvidenceRequest, username: string) => {
    try {
        const { course_id, module_id, section_id, type, content_file_type, source, tags } = submitReferralEvidenceReq;
        const userData = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        if (!course_id || !module_id || !section_id || !type || !content_file_type || !source) {
            return {
                success: false,
                message: "Missing required fields",
            };
        }
        let status = STATUS.uploaded.value;
        if (['video', 'image'].includes(content_file_type)) {
            status = STATUS.processing.value;
        }
        const courseTask = await ReferralEvidence.create({
            course_id: course_id,
            module_id: module_id,
            section_id: section_id,
            user_id: user.id,
            type: type,
            status: status,
            content_file_type: content_file_type,
            source: source,
            ...(tags && { tags: tags }),
        });
        return {
            success: true,
            message: "Referral evidence submitted successfully",
            data: courseTask
        };
    } catch (error) {
        console.error("submitReferralEvidence Error", error);
        const customLogData = {
            service_type: "starter_programs",
            type: "submit_referral_evidence_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to submit referral evidence",
            data: null
        };
    }
}

export const getReferralEvidence = async (getReferralEvidenceReq: getSectionTasksRequest, username: string) => {
    try {
        const { section_id } = getReferralEvidenceReq;
        const userData = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        const referralEvidence = await ReferralEvidence.findAll({
            where: { section_id: section_id, user_id: user.id },
            order: [['createdAt', 'DESC']],
        });
        referralEvidence.forEach((referralEvidence: any) => {
            if (!CONTENT_WITHOUT_SOURCE.includes(referralEvidence.type)) {
                referralEvidence.source = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${referralEvidence.source}`;
                referralEvidence.thumbnail = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${referralEvidence.thumbnail}`;
            }
        });
        return {
            success: true,
            message: "Referral evidence fetched successfully",
            data: referralEvidence
        };
    } catch (error) {
        console.error("getReferralEvidence Error", error);
        const customLogData = {
            service_type: "starter_programs",
            type: "get_referral_evidence_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to fetch referral evidence",
            data: null
        };
    }
} 
