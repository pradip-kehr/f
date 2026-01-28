import { col, fn, literal, Op, Sequelize, where } from "sequelize";
// import { CourseInstructor, CourseModules, Courses, CourseTasks, ModuleSections, Roles, Users } from "../../models";
import { CourseInstructor } from "../../db/models/CourseInstructor";
import { CourseModules } from "../../db/models/CourseModules";
import { Courses } from "../../db/models/Courses";
import { CourseTasks } from "../../db/models/CourseTasks";
import { ModuleSections } from "../../db/models/ModuleSections";
import { Roles } from "../../db/models/Role";
import { Users } from "../../db/models/Users";
import { getCourseThumbnailUrl, getDisplayStatus, getOptimizedImage, getThumbnailUrlFromStreamUrl, PutSignedUrlFunction } from "../helper";
import { AllCourseSubmittedTasksRequest, ApproveCourseTaskReq, GetModuleSectionRequest, ModuleSectionRequest, ModuleSectionStatus, TaskSectionsRequest, UploadDocumentSignedUrlArgType, } from "../models/moduleSection";
import { createQuestionnaire } from "../questionnaire/questionnaireApis";
import { COURSE_STATUS } from "../models/course";
import { STATUS, CONTENT_WITHOUT_SOURCE } from "../comman/constance";
import { updateSectionProgress } from "../courseProgress/courseprogress";
import { uploadCourseTaskFileTypes } from "../starterprograms/starterType";
import { TASK_TYPES } from "../starterprograms/starterType";
import { addCustomLog } from "../helper/addCustomeLog";
const CONTENT_TYPE = ['text', 'image', 'video', 'pdf', 'quiz', 'survey', 'activity'];

export const generateUploadDocumentSignedUrl = async (args: UploadDocumentSignedUrlArgType, username: string) => {
    try {
        const { file_type, content_type, hash } = args;
        let signedUrl = '';

        const key = `course/${Date.now()}.${file_type}`;
        if (uploadCourseTaskFileTypes.includes(file_type)) {
            signedUrl = await PutSignedUrlFunction({
                Bucket: process.env.FISLL_VIDEO_BUCKET!,
                Key: key,
                Expires: 3600,
                ContentType: content_type, // `video/${file_type}`,
                ContentMD5: hash,
            });
        } else {
            signedUrl = await PutSignedUrlFunction({
                Bucket: process.env.FISLL_STREAMING_BUCKET!,
                Key: key,
                Expires: 3600,
                ContentType: content_type, // `video/${file_type}`,
                ContentMD5: hash,
            });
        }

        return { signedUrl: signedUrl, file_path: key };
    } catch (error) {
        console.error("generateUploadDocumentSignedUrl:error", error);
        const customLogData = {
            service_type: "module_section",
            type: "generate_upload_document_signed_url_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { signedUrl: "", file_path: "", message: "Unable to generate signed url" };
    }
}

export const createModuleSection = async (request: ModuleSectionRequest, username: string) => {
    try {
        console.info("createModuleSection request", request);
        if (!request.module_id) {
            return {
                message: "Module id is required",
                success: false,
            }
        }
        const userData = await Users.findOne({
            where: { username: username },
            attributes: ["id"],
            include: [
                {
                    model: Roles,
                    as: 'role',
                    required: false,
                    attributes: ['role_name']
                },
            ],
        });
        const user = userData?.toJSON()
        if (!user) throw new Error("User not found");
        if (user?.role?.role_name !== 'admin') {
            const courseModule = await CourseModules.findOne({
                where: { id: request.module_id },
                include: [
                    {
                        model: Courses,
                        as: 'course',
                        required: true,
                        attributes: ['id', 'created_by'],
                        include: [
                            {
                                model: CourseInstructor,
                                as: 'instructors',
                                required: false,
                                attributes: ['user_id'],
                            }
                        ],
                    }
                ],
            });
            const data: CourseModules = courseModule?.get({ plain: true });
            if (!data?.course?.instructors.find(instructor => instructor.user_id === user?.id) && data?.course?.created_by !== user?.id) {
                return {
                    success: false,
                    message: "You are not allowed to create section in this game.",
                };

            }
        }
        const moduleSectionData = await ModuleSections.create({
            module_id: request?.module_id,
            title: request?.title || "",
            description: request?.description || "",
            type: request?.type || "",
            source: request?.source || "",
            duration: request?.duration || 0,
            order: request?.order || 0,
            status: (request?.status || COURSE_STATUS.draft),
            internal_process_status: ["video", "image"].includes(request?.type) ? STATUS?.processing.value : STATUS.complete.value,
            created_by: user?.id,
            ...(request?.task_type ? { task_type: request.task_type } : {}),
            ...(request?.task_interval ? { task_interval: request.task_interval } : {}),
            ...(request?.task_count ? { task_count: request.task_count } : {}),
            ...(request?.referral_count ? { referral_count: request.referral_count } : {}),
            auto_approve_task: request.auto_approve_task,
        });
        console.info("createModuleSection", moduleSectionData);
        if (['quiz', 'survey', 'activity'].includes(request?.type) && request?.questions?.length) {
            const moduleSectionId = moduleSectionData?.id;
            request.questions.forEach((question) => {
                question.section_id = moduleSectionId;
            });
            const questionnaireData = await createQuestionnaire(request?.questions || [])
            console.info("questionnaireDataCreateModuleSection", questionnaireData);
        }
        return {
            message: "Module Section created successfully",
            success: true,
        };
    } catch (e) {
        console.error("Module Section Error", e);
        const customLogData = {
            service_type: "module_section",
            type: "create_module_section_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Module Section created failed",
            success: false,
            data: []
        };
    }
}

export const getModuleSections = async (request: GetModuleSectionRequest, username: string) => {
    try {
        const searchLower = request?.search?.toLowerCase() || "";
        const moduleSectionData = await ModuleSections.findAll({
            where: {
                status: ModuleSectionStatus.ACTIVE,
                module_id: request.module_id,
                [Op.and]: [
                    (searchLower ? {
                        [Op.or]: [
                            where(fn("LOWER", col("ModuleSections.title")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("ModuleSections.description")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                        ]
                    } : {})
                ],
            },
            order: [["order", "ASC"]],
            limit: request.pageSize,
            offset: (request.page - 1) * request.pageSize,
            nest: true,
            raw: true
        });
        const data = [];
        for (let i = 0; i < moduleSectionData?.length; i++) {
            const value = moduleSectionData[i];
            let source = value.source;
            if (!CONTENT_WITHOUT_SOURCE.includes(value.type)) {
                source = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${value.source}`
            }
            data.push({
                ...value,
                source,
                status: getDisplayStatus({ system_status: value.internal_process_status, user_status: value.status }),
            });
        }
        console.info("getModuleSections", JSON.stringify(data), JSON.stringify(moduleSectionData));
        return {
            message: "Module Section fetched successfully",
            success: true,
            data: data,
            page: request.page,
            pageSize: request.pageSize,
        };
    } catch (error) {
        console.error("getModuleSections", error)
        const customLogData = {
            service_type: "module_section",
            type: "get_module_sections_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to find Module Sections",
            success: false
        };
    }
}

export const getModuleSectionById = async (id: string, username: string) => {
    try {
        const moduleSectionInstance = await ModuleSections.findOne({
            where: {
                id: id,
            },
            include: [
                {
                    model: Users,
                    as: "creator",
                    attributes: [
                        "id",
                        "first_name",
                        "last_name",
                        "email",
                        "username",
                        "display_name",
                        "profile_url"
                    ],
                    required: false
                }
            ],
            nest: true,
            // raw: true,
        });
        const moduleSectionData = moduleSectionInstance?.get({ plain: true });
        if (moduleSectionData?.creator) {
            moduleSectionData.creator.profile_url = getOptimizedImage(moduleSectionData.creator?.profile_url || "");
        }
        if (moduleSectionData)
            moduleSectionData.status = getDisplayStatus({ system_status: moduleSectionData?.internal_process_status, user_status: moduleSectionData?.status }) || "";
        return {
            message: "Module Section fetched successfully",
            success: true,
            data: moduleSectionData
        };
    } catch (error) {
        console.error("getModuleSectionById", error)
        const customLogData = {
            service_type: "module_section",
            type: "get_module_section_by_id_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to find Module Section data",
            success: false
        };
    }
}

export const updateModuleSection = async (request: ModuleSectionRequest, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ["id"] });
        const user = userData?.toJSON()
        if (!user) throw new Error("User not found");
        if (user?.role?.role_name !== 'admin') {
            const courseModule = await CourseModules.findOne({
                where: { id: request.module_id },
                include: [
                    {
                        model: Courses,
                        as: 'course',
                        required: true,
                        attributes: ['id', 'created_by'],
                        include: [
                            {
                                model: CourseInstructor,
                                as: 'instructors',
                                required: false,
                                attributes: ['user_id'],
                            }
                        ],
                    }
                ],
            });
            const data: CourseModules = courseModule?.get({ plain: true });
            if (!data?.course?.instructors.find(instructor => instructor.user_id === user?.id) && data?.course?.created_by !== user?.id) {
                return {
                    success: false,
                    message: "You are not allowed to update section in this game.",
                };

            }
        }
        const moduleSectionData = await ModuleSections.update({
            updated_by: user?.id,
            updatedAt: new Date(),
            ...(request.title ? { title: request.title } : {}),
            ...(request.description ? { description: request.description } : {}),
            ...(request.type ? { type: request.type } : {}),
            ...(request.source ? { source: request.source } : {}),
            ...(request.duration ? { duration: request.duration } : {}),
            ...(request.order ? { order: request.order } : {}),
            ...(request.status ? { status: request.status } : {}),
            ...(request?.task_type ? { task_type: request.task_type } : {}),
            ...(request?.task_interval ? { task_interval: request.task_interval } : {}),
            ...(request?.task_count ? { task_count: request.task_count } : {}),
            ...(request?.referral_count ? { referral_count: request.referral_count } : {}),
            ...(typeof request.auto_approve_task === 'boolean' ? { auto_approve_task: request.auto_approve_task } : {}),
        }, {
            where: {
                id: request.id,
            },
        });
        if (['quiz', 'survey', 'activity'].includes(request?.type) && CONTENT_TYPE.includes(request?.type) && request?.questions?.length) {
            const moduleSectionId = request?.id || "";
            request.questions.forEach((question) => {
                question.section_id = moduleSectionId;
            });
            const questionnaireData = await createQuestionnaire(request?.questions || [])
            console.info("questionnaireDataUpdateModuleSection", questionnaireData);
        }
        return {
            message: "Module Section updated successfully",
            success: true,
            data: moduleSectionData
        };
    } catch (error) {
        console.error("Module Section Error", error);
        const customLogData = {
            service_type: "module_section",
            type: "update_module_section_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Module Section updated failed",
            success: false,
            data: []
        };
    }
}

export const deleteModuleSection = async (id: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ["id"] });
        const user = userData?.toJSON()
        if (!user) throw new Error("User not found");
        if (user?.role?.role_name !== 'admin') {
            const courseSection = await ModuleSections.findOne({
                where: { id: id },
                include: [
                    {
                        model: CourseModules,
                        as: 'course_module',
                        required: true,
                        include: [
                            {
                                model: Courses,
                                as: 'course',
                                required: true,
                                attributes: ['id', 'created_by'],
                                include: [
                                    {
                                        model: CourseInstructor,
                                        as: 'instructors',
                                        required: false,
                                        attributes: ['user_id'],
                                    }
                                ],
                            }
                        ],
                    }
                ]
            });
            const data: ModuleSections = courseSection?.get({ plain: true });
            console.info('courseSecion', courseSection, data);
            if (!data?.course_module?.course?.instructors.find(instructor => instructor.user_id === user?.id) && data?.course_module?.course?.created_by !== user?.id) {
                return {
                    success: false,
                    message: "You are not allowed to delete section in this game.",
                };

            }
        }
        const moduleSectionData = await ModuleSections.update({
            status: COURSE_STATUS.deleted,
            updated_by: user?.id,
            deletedAt: new Date(),
        }, {
            where: {
                id: id,
            },
        });
        console.info("Module Section deleted successfully", moduleSectionData);
        return {
            message: "Module Section deleted successfully",
            success: true,
        };
    } catch (error) {
        console.error("Module Section Error", error);
        const customLogData = {
            service_type: "module_section",
            type: "delete_module_section_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Module Section deleted failed",
            success: false,
        };
    }
}

export const getSectionWithModuleAndCourseData = async (id: string, courseId: string, username: string) => {
    try {
        const userData = await Users.findOne({
            where: {
                username: username,
            },
            include: [
                {
                    model: Roles,
                    as: "role",
                    required: false,
                }
            ]
        });
        const user = userData?.toJSON()
        if (!user?.id) {
            return {
                success: false,
                message: "User not found."
            }
        }
        const moduleSectionDataProm = ModuleSections.findOne({
            where: {
                id: id,
                status: { [Op.ne]: COURSE_STATUS.deleted },
                ...(user?.role?.role_name != 'admin' ? {
                    [Op.or]: [
                        { created_by: user?.id },
                        literal(`"course_module->course->instructors"."user_id" = '${user?.id}'`)
                    ]
                } : {})
            },
            include: [
                {
                    model: CourseModules,
                    as: "course_module",
                    required: true,
                    include: [
                        {
                            model: Courses,
                            as: "course",
                            required: true,
                            where: {
                                id: courseId,
                            },
                            include: [
                                {
                                    model: CourseInstructor,
                                    as: 'instructors',
                                    required: false,
                                    attributes: [],
                                }
                            ]
                        },
                    ],
                },
            ],
        });
        const taskStatsPromise = getSubmissionStats(id);
        const [moduleSectionData, taskStats] = await Promise.all([moduleSectionDataProm, taskStatsPromise]);
        let data = moduleSectionData?.get({ plain: true });
        if (!data?.id) {
            return {
                message: "Section is not available or you don't have access to it.",
                success: false,
            }
        }
        if (data?.id) {
            data = {
                ...data,
                status: getDisplayStatus({ system_status: data?.internal_process_status, user_status: data?.status }) || "",
                module_id: data?.course_module?.id,
                module_name: data?.course_module?.title,
                course_name: data?.course_module?.course?.title,
            }
        }
        console.info("getSectionWithModuleAndCourseData core", data, taskStats, STATUS);
        return {
            message: "Section fetched successfully",
            success: true,
            data: data,
            approved_tasks_count: taskStats?.approved_tasks_count || 0,
            rejected_tasks_count: taskStats?.rejected_tasks_count || 0,
            in_review_tasks_count: taskStats?.in_review_tasks_count || 0,
        }
    } catch (error) {
        console.error("getSectionWithModuleAndCourseData Error", error)
        const customLogData = {
            service_type: "module_section",
            type: "get_section_with_module_and_course_data_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to find Section data",
            success: false,
            approved_users: 0,
            rejected_users: 0,
            in_review_users: 0,
        };
    }
}

export const getSubmissionStats = async (section_id: string) => {
    try {
        const userStatusCounts = await CourseTasks.findOne({
            attributes: [
                // "status",
                // [fn("COUNT", fn("DISTINCT", col("user_id"))), "userCount"],
                [
                    fn('COUNT', literal(`CASE WHEN status = '${STATUS.approved.value}' THEN 1 END`)),
                    'approved_tasks_count',
                ],
                [
                    fn('COUNT', literal(`CASE WHEN status = '${STATUS.rejected.value}' THEN 1 END`)),
                    'rejected_tasks_count',
                ],
                [
                    fn('COUNT', literal(`CASE WHEN status = '${STATUS.in_review.value}' THEN 1 END`)),
                    'in_review_tasks_count',
                ],
            ],
            where: {
                section_id,
            },
            // group: ["status"],
            raw: true,
            nest: true,
            paranoid: false,
        });
        console.info("getSubmissionStats original", JSON.stringify(userStatusCounts));
        return userStatusCounts;
    } catch (error) {
        console.error("getSubmissionStats Error", error)
        return Promise.resolve({
            approved_tasks_count: 0,
            rejected_tasks_count: 0,
            in_review_tasks_count: 0,
        });
    }
}

export const getUserWithSectionTask = async ({ page = 1, pageSize = 10, search = "", section_id, status }: { page: number, pageSize: number, search: string, section_id: string, status: string }, username: string) => {
    try {
        const searchLower = search?.toLowerCase() || "";
        const users = await Users.findAndCountAll({
            include: [
                {
                    model: CourseTasks,
                    as: 'course_tasks',
                    required: true,
                    where: {
                        section_id: section_id,
                        ...(status ? { status: status } : {}),
                    },
                    order: [['createdAt', 'ASC']],
                    paranoid: false,
                },
            ],
            where: {
                [Op.and]: [
                    (searchLower ? {
                        [Op.or]: [
                            where(fn("LOWER", col("Users.first_name")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Users.last_name")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Users.username")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                        ]
                    } : {})
                ]
            },
            distinct: true,
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });
        console.info("getUserWithSectionTask original", JSON.stringify(users));
        const data = [];
        for (let i = 0; i < users?.rows?.length; i++) {
            const user = users?.rows[i].get({ plain: true });
            let courseTasks = [];
            for (let j = 0; j < user?.course_tasks?.length; j++) {
                const courseTask = user?.course_tasks[j];
                courseTasks.push({
                    ...courseTask,
                    status: getDisplayStatus({ system_status: courseTask?.status, user_status: courseTask?.status }) || "",
                    source: !CONTENT_WITHOUT_SOURCE.includes(courseTask?.content_file_type) ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${courseTask?.source}` : courseTask?.source
                });
            }
            data.push({
                ...user,
                profile_url: getOptimizedImage(user?.profile_url || ""),
                course_tasks: courseTasks,
            });
        }
        console.info("getUserWithSectionTask changed", JSON.stringify(data));
        return {
            message: "User with section task fetched successfully",
            success: true,
            page: page,
            pageSize: pageSize,
            total: users?.count || 0,
            data: data || []
        };
    } catch (error) {
        console.error("getUserWithSectionTask error", error)
        const customLogData = {
            service_type: "module_section",
            type: "get_user_with_section_task_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to find user with section task data",
            success: false
        };
    }
}

export const approveCourseTask = async ({ user_id, section_id, status, comment }: ApproveCourseTaskReq, username: string) => {
    try {
        if (![STATUS.approved.value, STATUS.rejected.value].includes(status)) {
            return {
                message: "Invalid status",
                success: false,
            }
        }
        const userData = await Users.findOne({
            where: { username: username },
            attributes: ["id"],
            include: [
                {
                    model: Roles,
                    as: 'role',
                    attributes: ['role_name']
                }
            ]

        });
        const user = userData?.toJSON()
        if (!user) throw new Error("User not found");
        if (user?.role?.role_name !== 'admin') {
            const sectionInfo = await ModuleSections.findOne({
                where: {
                    id: section_id,
                    [Op.or]: [
                        { created_by: user?.id },
                        literal(`"course_module->course->instructors"."user_id" = '${user?.id}'`)
                    ]
                },
                include: [
                    {
                        model: CourseModules,
                        as: 'course_module',
                        required: true,
                        attributes: [],
                        include: [
                            {
                                model: Courses,
                                as: 'course',
                                required: true,
                                attributes: [],
                                include: [
                                    {
                                        model: CourseInstructor,
                                        as: 'instructors',
                                        required: false,
                                        attributes: [],
                                    }
                                ]
                            }
                        ]
                    }
                ]
            });
            if (!sectionInfo) {
                return {
                    message: `You are not allowed to ${status.replace('ed', '')} this task.`,
                    success: false,
                }
            }
        }

        const courseTaskData = await CourseTasks.update({
            status: status,
            comment: comment,
            // updated_by: user?.id,
            updatedAt: new Date(),
            ...(status === STATUS.rejected.value ? { deletedAt: new Date() } : {}),
        }, {
            where: {
                // ...(task_id ? { id: task_id } : {}),
                user_id: user_id,
                section_id: section_id,
            },
        });

        // currently i'm not passing task_id so it will approve all the task and if all the task is approved then it will update the progress
        // if in future we pass task_id then you need to fetch all the task and check if all the task is approved then update the progress

        if (courseTaskData && status === STATUS.approved.value) {
            await updateSectionProgress({ section_id, user_id, progress: 100 });
        }
        console.info("approveCourseTask core", courseTaskData);
        return {
            message: `Game Task ${status} successfully`,
            success: true,
            data: courseTaskData
        };
    } catch (error) {
        console.error("approveCourseTask Error", error);
        const customLogData = {
            service_type: "module_section",
            type: "approve_course_task_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: `Game Task failed to ${status}`,
            success: false,
            data: []
        };
    }
}

export const getAllCourseSubmittedTasksData = async ({ page = 1, pageSize = 10, search = "", status }: AllCourseSubmittedTasksRequest, username: string) => {
    try {
        const searchLower = search?.toLowerCase() || "";
        const users = await Users.findAndCountAll({
            include: [
                {
                    model: CourseTasks,
                    as: 'course_tasks',
                    required: true,
                    where: {
                        ...(status ? { status: status } : {}),
                    },
                    order: [['createdAt', 'ASC']],
                    paranoid: false,
                    include: [
                        {
                            model: Courses,
                            as: "course",
                            attributes: ["id", "title", "description"],
                            required: true,
                        },
                        {
                            model: CourseModules,
                            as: "module",
                            attributes: ["id", "title", "description"],
                            required: true,
                        },
                        {
                            model: ModuleSections,
                            as: "section",
                            attributes: [
                                "id", "title", "description",
                                "type", "source", "duration", "order", "status",
                                "task_type", "task_interval", "task_count", "referral_count",
                            ],
                            required: true,
                        },
                    ],
                },
            ],
            where: {
                [Op.and]: [
                    (searchLower ? {
                        [Op.or]: [
                            where(fn("LOWER", col("Users.first_name")), {
                                [Op.like]: `%${searchLower}%`,
                            }),
                            where(fn("LOWER", col("Users.last_name")), {
                                [Op.like]: `%${searchLower}%`,
                            }),
                            where(fn("LOWER", col("Users.username")), {
                                [Op.like]: `%${searchLower}%`,
                            }),
                            { "$course_tasks.course.title$": { [Op.iLike]: `%${searchLower}%` } },
                            { "$course_tasks.module.title$": { [Op.iLike]: `%${searchLower}%` } },
                            { "$course_tasks.section.title$": { [Op.iLike]: `%${searchLower}%` } },
                        ],
                    } : {})
                ]
            },
            order: [[col("course_tasks.createdAt"), "ASC"]],
            subQuery: false,
            // distinct: true,
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });
        console.info("getAllCourseSubmittedTasks original", JSON.stringify(users));
        const transformedUsers = users.rows.flatMap((userInstance) => {
            const user = userInstance.get({ plain: true });
            const groupedBySection = user?.course_tasks?.reduce((acc: any, task: any) => {
                if (!acc[task.section_id]) {
                    acc[task.section_id] = [];
                }

                acc[task.section_id].push({
                    ...task,
                    status:
                        getDisplayStatus({
                            system_status: task.status,
                            user_status: task.status,
                        }) || "",
                    source: !CONTENT_WITHOUT_SOURCE.includes(task.content_file_type)
                        ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${task.source}`
                        : task.source,
                });

                return acc;
            }, {} as Record<string, CourseTasks[]>);

            return Object.values(groupedBySection).map((tasks) => ({
                ...user,
                profile_url: getOptimizedImage(user.profile_url || ""),
                course_tasks: tasks,
            }));
        });
        console.info("getAllCourseSubmittedTasks changed", JSON.stringify(transformedUsers));
        return {
            message: "User with section task fetched successfully",
            success: true,
            page: page,
            pageSize: pageSize,
            total: users?.count || 0,
            data: transformedUsers || []
        };
    } catch (error) {
        console.error("getAllCourseSubmittedTasks error", error)
        const customLogData = {
            service_type: "module_section",
            type: "get_all_course_submitted_tasks_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to find user with section task data",
            success: false
        };
    }
}

export const getTaskSections = async ({ page = 1, pageSize = 10, search = "", status, auto_approve_task }: TaskSectionsRequest, username: string) => {
    let searchLower = search?.toLowerCase() || "";
    try {
        const userData = await Users.findOne({
            where: {
                username,
            },
            include: [
                {
                    model: Roles,
                    as: "role",
                    required: false,
                }
            ]
        });
        const user = userData?.toJSON()
        if (!user?.id) {
            return {
                success: false,
                message: "User not found."
            }
        }
        const taskSections = await ModuleSections.findAndCountAll({
            include: [
                {
                    model: CourseModules,
                    as: 'course_module',
                    required: true,
                    attributes: ['id', 'title', 'description'],
                    include: [
                        {
                            model: Courses,
                            as: 'course',
                            required: true,
                            attributes: ['id', 'title', 'description', 'thumbnail'],
                            include: [
                                {
                                    model: CourseInstructor,
                                    as: 'instructors',
                                    required: false,
                                    attributes: [],
                                    where: {
                                        user_id: user?.id
                                    }
                                }
                            ]
                        },
                    ],
                },
                {
                    model: CourseTasks,
                    as: 'section_tasks',
                    required: true,
                    attributes: [],
                    paranoid: false,
                }
            ],
            where: {
                status: { [Op.ne]: STATUS.deleted.value },
                task_type: { [Op.in]: [TASK_TYPES.multi_day.value, TASK_TYPES.single_time.value] },

                [Op.and]: [
                    ...(user?.role?.role_name != 'admin' ?
                        [{
                            [Op.or]: [
                                { created_by: user?.id },
                                literal(
                                    `"course_module->course->instructors"."user_id" = '${user?.id}'`
                                )
                            ]
                        }] : []),
                    (status ? { status: status } : {}),
                    (auto_approve_task ? (auto_approve_task === 'true' ? { auto_approve_task: true } : {
                        auto_approve_task: {
                            [Op.or]: [false, null],
                        },
                    }) : {}),
                    (searchLower ? {
                        [Op.or]: [
                            where(fn('LOWER', col('ModuleSections.title')), {
                                [Op.like]: `%${searchLower}%`,
                            }),
                            where(fn('LOWER', col('course_module.title')), {
                                [Op.like]: `%${searchLower}%`,
                            }),
                            where(fn('LOWER', col('course_module->course.title')), {
                                [Op.like]: `%${searchLower}%`,
                            }),
                        ],
                    } : {})
                ]
            },
            attributes: {
                include: [
                    [
                        fn('COUNT', literal(`CASE WHEN section_tasks.status = '${STATUS.approved.value}' THEN 1 END`)),
                        'approved_tasks_count',
                    ],
                    [
                        fn('COUNT', literal(`CASE WHEN section_tasks.status = '${STATUS.rejected.value}' THEN 1 END`)),
                        'rejected_tasks_count',
                    ],
                    [
                        fn('COUNT', literal(`CASE WHEN section_tasks.status = '${STATUS.in_review.value}' THEN 1 END`)),
                        'in_review_tasks_count',
                    ],
                ],
            },
            group: [
                'ModuleSections.id',
                'course_module.id',
                'course_module->course.id',
            ],
            limit: pageSize,
            subQuery: false,
            offset: (page - 1) * pageSize,
            order: [['order', 'ASC']],
        });
        console.info("getTaskSections", JSON.stringify(taskSections));
        const data = [];
        for (let i = 0; i < taskSections?.rows?.length; i++) {
            const taskSection = taskSections?.rows[i]?.get({ plain: true });
            const courseModule = taskSection?.course_module;
            const course = courseModule?.course;
            data.push({
                ...taskSection,
                status: getDisplayStatus({ system_status: taskSection?.internal_process_status, user_status: taskSection?.status }) || "",
                course_module: {
                    ...courseModule,
                    course: {
                        ...course,
                        thumbnail: course?.thumbnail ? getCourseThumbnailUrl(course?.thumbnail || "") : getThumbnailUrlFromStreamUrl(course?.video_url || ""),
                    }
                }
            });
        }
        return {
            message: "Task Sections fetched successfully",
            success: true,
            data: data || [],
            total: taskSections?.count?.length || 0,
            page: page,
            pageSize: pageSize,
        };
    } catch (error) {
        console.error("getTaskSections error", error)
        const customLogData = {
            service_type: "module_section",
            type: "get_task_sections_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to find Task Sections",
            success: false,
            total: 0,
            page: 0,
            pageSize: 0,
            data: []
        };
    }
}
