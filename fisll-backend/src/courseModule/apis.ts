import { col, fn, literal, Op, where } from "sequelize";
// import { Users, CourseModules, Courses, ModuleSections, SectionProgress, CourseTasks, CourseModuleReview, Questions, QuestionAnswer, Roles, CourseInstructor } from "../../models";
import { Users } from "../../db/models/Users";
import { CourseModules } from "../../db/models/CourseModules";
import { Courses } from "../../db/models/Courses";
import { ModuleSections } from "../../db/models/ModuleSections";
import { SectionProgress } from "../../db/models/SectionProgress";
import { CourseTasks } from "../../db/models/CourseTasks";
import { CourseModuleReview } from "../../db/models/CourseModuleReview";
import { Questions } from "../../db/models/Questionnaire";
import { QuestionAnswer } from "../../db/models/QuestionAnswer";
import { Roles } from "../../db/models/Role";
import { CourseInstructor } from "../../db/models/CourseInstructor";
import { CourseModuleRequest, CourseModuleStatus, GetCourseModuleRequest, ModuleSectionData } from "../models/courseModules";
import { getDisplayStatus, getOptimizedImage, PutSignedUrlFunction } from "../helper";
import { COURSE_STATUS, GenerateSignedUrlRequest } from "../models/course";
import { CourseModuleReviewType, GetCourseModuleReviewRequest, ModuleSectionStatus } from "../models/moduleSection";
import { CONTENT_WITHOUT_SOURCE, STATUS } from "../comman/constance";
import { addCustomLog } from "../helper/addCustomeLog";

export const generatethumbnailUploadVSignedUrl = async (args: GenerateSignedUrlRequest) => {
    try {
        const { file_type, hash } = args;
        const key = `course/thumbnail/${Date.now()}.${file_type}`;
        let signedUrl = '';
        signedUrl = await PutSignedUrlFunction({
            Bucket: process.env.FISLL_VIDEO_BUCKET!,
            Key: key,
            Expires: 3600,
            ContentType: `image/${file_type}`,
            ContentMD5: hash,
        });
        console.info("generatethumbnailUploadVSignedUrl:", args, signedUrl);
        return { signedUrl: signedUrl, file_path: key };
    } catch (error) {
        console.error("generatethumbnailUploadVSignedUrl:error", error);
        return { signedUrl: "" };
    }
}

export const createCourseModule = async (courseModule: CourseModuleRequest, username: string) => {
    try {
        console.info("createCourseModule req", courseModule);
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
            const update_course = await Courses.findOne({
                where: { id: courseModule.course_id },
                attributes: ['is_active'],
                include: [
                    {
                        model: CourseInstructor,
                        as: 'instructors',
                        required: false,
                        attributes: ['user_id'],
                    }
                ],
            });
            const course: Courses = update_course?.get({ plain: true });
            if (!course?.instructors.find(instructor => instructor.user_id === user?.id) && course.created_by !== user?.id) {
                return {
                    success: false,
                    message: "You are not allowed to add module in this game.",
                };

            }
        }
        const courseModulePro = CourseModules.create({
            title: courseModule.title,
            description: courseModule.description,
            xp: courseModule?.xp || 0,
            course_id: courseModule.course_id,
            order: courseModule?.order || 0,
            created_by: user?.id,
            updated_by: user?.id,
            status: courseModule.status || COURSE_STATUS.active,
            min_required_sections: courseModule?.min_required_sections || 0,
            learning_objective: JSON.stringify(courseModule?.learning_objective) || "",
            key_takeaways: JSON.stringify(courseModule?.key_takeaways) || "",
        });
        const coursePro = Courses.increment("module_count", { by: 1, where: { id: courseModule.course_id } });
        const [courseModuleData] = await Promise.all([courseModulePro, coursePro]);
        console.info("gameModuleData", courseModuleData);
        return {
            message: "Game Module created successfully",
            success: true,
            data: courseModuleData
        };
    } catch (e) {
        console.error("Game Module Error", e);
        const customLogData = {
            service_type: "course",
            type: "create_course_module_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module created failed",
            success: false,
            data: []
        };
    }
}

export const getCourseModules = async ({ course_id, page = 0, pageSize = 10, search, }: GetCourseModuleRequest, username: string) => {
    try {
        const searchLower = search?.toLowerCase() || "";
        const courseModuleData = await CourseModules.findAll({
            where: {
                status: { [Op.ne]: COURSE_STATUS.deleted },
                course_id,
                [Op.and]: [
                    searchLower
                        ? {
                            [Op.or]: [
                                where(fn('LOWER', col('CourseModules.title')), {
                                    [Op.like]: `%${searchLower}%`,
                                }),
                                where(fn('LOWER', col('CourseModules.description')), {
                                    [Op.like]: `%${searchLower}%`,
                                }),
                            ],
                        }
                        : {},
                ],
            },
            include: [
                {
                    model: ModuleSections,
                    as: 'sections',
                    required: false,
                    attributes: [
                        'id',
                        'module_id',
                        'title',
                        'description',
                        'duration',
                        "type",
                        'source',
                        'order',
                        'internal_process_status',
                        'status',
                        'task_type',
                        'task_count',
                        'task_interval',
                        'referral_count',
                        'auto_approve_task',
                        'createdAt',
                        'updatedAt',
                    ],
                    where: {
                        status: { [Op.ne]: COURSE_STATUS.deleted },
                    },
                    order: [['order', 'ASC']],
                    separate: true,
                },
            ],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [['order', 'ASC']],
            raw: false,
            subQuery: false,
        });
        const data = [];

        for (let i = 0; i < courseModuleData.length; i++) {
            const courseModule = courseModuleData[i].get({ plain: true });
            if (courseModule.sections?.length) {
                courseModule.sections = courseModule.sections.map((section: ModuleSectionData) => {
                    return {
                        ...section,
                        status: getDisplayStatus({ system_status: section.internal_process_status, user_status: section.status }),
                        source: !CONTENT_WITHOUT_SOURCE.includes(section.type) ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${section.source}` : section.source
                    }
                });
            }
            data.push({
                ...courseModule,
                learning_objective: courseModule?.learning_objective ? JSON.parse(courseModule.learning_objective) : [],
                key_takeaways: courseModule?.key_takeaways ? JSON.parse(courseModule.key_takeaways) : [],
            });
        }
        console.info(courseModuleData, JSON.stringify(data), "getCourseModules");
        return {
            message: "Game Module fetched successfully",
            success: true,
            data: data,
            page,
            total: data?.length || 0,
            pageSize
        };
    } catch (error) {
        console.error("getCourseModules Error", error);
        const customLogData = {
            service_type: "course",
            type: "get_course_modules_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module fetched failed",
            success: false,
            data: [],
            page,
            total: 0,
            pageSize
        };
    }
};

export const updateCourseModule = async (courseModule: CourseModuleRequest, username: string) => {
    try {
        console.info("updateCourseModule req", courseModule);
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
            const update_course = await Courses.findOne({
                where: { id: courseModule.course_id },
                attributes: ['id', 'created_by'],
                include: [
                    {
                        model: CourseInstructor,
                        as: 'instructors',
                        required: false,
                        attributes: ['user_id'],
                    }
                ],
            });
            const course: Courses = update_course?.get({ plain: true });
            if (!course?.instructors.find(instructor => instructor.user_id === user?.id) && course.created_by !== user?.id) {
                return {
                    success: false,
                    message: "You are not allowed to update module for this game.",
                };

            }
        }
        const courseModuleData = await CourseModules.update({
            ...(courseModule.title ? { title: courseModule.title } : {}),
            ...(courseModule.description ? { description: courseModule.description } : {}),
            ...(courseModule.xp ? { xp: courseModule.xp } : {}),
            ...(courseModule.order ? { order: courseModule.order } : {}),
            ...(courseModule.status ? { status: courseModule.status } : {}),
            ...(typeof courseModule?.min_required_sections === 'number' ? { min_required_sections: courseModule.min_required_sections } : {}),
            ...(courseModule?.learning_objective ? { learning_objective: JSON.stringify(courseModule.learning_objective) } : {}),
            ...(courseModule?.key_takeaways ? { key_takeaways: JSON.stringify(courseModule.key_takeaways) } : {}),
            updated_by: user?.id,
        }, {
            where: {
                id: courseModule.id,
            },
        });
        console.info("courseModuleData", courseModuleData);
        return {
            message: "Game Module updated successfully",
            success: true,
            courseModuleData
        };
    } catch (e) {
        console.error("courseModuleData Error", e);
        const customLogData = {
            service_type: "course",
            type: "update_course_module_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module updated failed",
            success: false,
            data: []
        };
    }
}

export const deleteCourseModule = async (id: string, username: string) => {
    try {
        const userData = await Users.findOne({
            where: { username: username }, attributes: ["id"],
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
                where: { id: id },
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
                    message: "You are not allowed to delete module for this game.",
                };

            }
        }
        const [_count, courseModuleData] = await CourseModules.update({
            status: COURSE_STATUS.deleted,
            updated_by: user?.id,
            deletedAt: new Date(),
        }, {
            where: {
                id: id,
            },
            returning: true,
        });
        if (courseModuleData?.length > 0) {
            const courseUpdate = Courses.decrement("module_count", { by: 1, where: { id: courseModuleData[0].course_id } });
            console.info("game module decrement", courseUpdate);
        }
        console.info("Game Module deleted successfully", JSON.stringify(courseModuleData));
        return {
            message: "Game Module deleted successfully",
            success: true,
        };
    } catch (e) {
        console.error("Game Module Error", e);
        const customLogData = {
            service_type: "course",
            type: "delete_course_module_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module deleted failed",
            success: false,
        };
    }
}

export const getCourseModuleById = async (id: string, username: string) => {
    try {
        const courseModuleDataInstance = await CourseModules.findOne({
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
                },
                {
                    model: Courses,
                    as: 'course',
                    required: false,
                    attributes: ['title', 'id'],
                },
            ],
            nest: true,
            // raw: true,
        });
        const courseModuleData = courseModuleDataInstance?.get({ plain: true });
        console.info("courseModuleData", JSON.stringify(courseModuleData));
        if (courseModuleData?.creator) {
            courseModuleData.creator.profile_url = getOptimizedImage(courseModuleData.creator?.profile_url || "");
        }
        if (courseModuleData?.learning_objective) {
            courseModuleData.learning_objective = JSON.parse(courseModuleData.learning_objective);
        }
        if (courseModuleData?.key_takeaways) {
            courseModuleData.key_takeaways = JSON.parse(courseModuleData.key_takeaways);
        }
        return {
            message: "Game Module fetched successfully",
            success: true,
            data: courseModuleData
        };
    } catch (e) {
        console.error("Game Module Error getCourseModuleById", e);
        const customLogData = {
            service_type: "course",
            type: "get_course_module_by_id_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module fetched failed",
            success: false,
            data: []
        };
    }
}

export const getCourseModulesWithSections = async (course_id: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ["id", 'referral_code'] });
        const user = userData?.toJSON()
        if (!user) throw new Error("User not found");
        const courseModuleData = await CourseModules.findAll({
            where: {
                course_id: course_id,
                status: CourseModuleStatus.ACTIVE
            },
            include: [
                {
                    model: ModuleSections,
                    as: "sections",
                    attributes: [
                        "id",
                        "title",
                        "description",
                        "type",
                        "source",
                        "duration",
                        "order",
                        "status",
                        "task_interval",
                        "task_count",
                        "task_type",
                        "referral_count",
                        "auto_approve_task"
                    ],
                    order: [["order", "ASC"]],
                    where: {
                        status: ModuleSectionStatus.ACTIVE,
                        internal_process_status: STATUS.complete.value
                    },
                    separate: true,
                    required: false,
                    include: [
                        {
                            model: SectionProgress,
                            as: 'sectionProgresses',
                            where: { user_id: user.id },
                            required: false,
                            attributes: ['id', 'is_completed', 'progress']
                        },
                        {
                            model: CourseTasks,
                            as: 'section_tasks',
                            where: {
                                user_id: user.id,
                                status: { [Op.ne]: STATUS.rejected.value }
                            },
                            required: false,
                            attributes: [
                                "id",
                                "course_id",
                                "module_id",
                                "section_id",
                                "content_file_type",
                                "source",
                                "tags",
                                "thumbnail",
                                "status",
                                "createdAt",
                                "updatedAt",
                                "auto_approved"
                            ]
                        },
                        {
                            model: Questions,
                            as: 'questions',
                            required: false,
                            attributes: [
                                "id",
                                "section_id",
                                "question_text",
                                "question_description",
                                "question_type",
                                "correct_answer",
                                "question_options",
                                "is_required",
                                "status",
                                "order_number",
                                "createdAt",
                                "updatedAt",
                                "deletedAt",
                            ],
                            include: [
                                {
                                    model: QuestionAnswer,
                                    as: 'answers',
                                    where: {
                                        user_id: user.id,
                                    },
                                    required: false,
                                    attributes: [
                                        "id",
                                        "question_id",
                                        "answer",
                                        "selected_options",
                                        "user_id",
                                        "createdAt",
                                        "updatedAt",
                                        "deletedAt",
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ],
            order: [['order', 'ASC']],
        });

        let signUpWithReferralCount = 0;
        if (user.referral_code) {
            signUpWithReferralCount = await Users.count({
                where: { referral_by: user.referral_code },
            });
        }

        const courseModuleDataWithProgress = courseModuleData.map((module: any) => {
            // 1. Convert the ORM model instance to a plain JavaScript object
            const moduleJson = module.toJSON();

            // 2. Modify the sections within the new plain object
            moduleJson.sections?.forEach((section: any) => {
                if (!CONTENT_WITHOUT_SOURCE.includes(section.type) && !!section.source) {
                    section.source = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${section.source}`;
                }
                section.section_tasks.forEach((task: any) => {
                    if (task.source) {
                        task.source = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${task.source}`;
                    }
                    if (task.thumbnail) {
                        task.thumbnail = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${task.thumbnail}`;
                    }
                })

                section.section_progress = section.sectionProgresses?.length > 0 ? section.sectionProgresses[0].progress : 0;
                section.is_completed = section.sectionProgresses?.length > 0 ? section.sectionProgresses[0].is_completed : false;
                if (section.type === 'task' && section.task_type === 'referral') {
                    section.referred_count = signUpWithReferralCount;
                }
                const is_completed = section.sectionProgresses?.length > 0 ? section.sectionProgresses[0].is_completed : false;
                section.current_progress = section.section_tasks?.length > 0 ? true : false;
                if (is_completed) {
                    section.current_progress = false;
                }
            });

            // 3. Calculate the progress metrics
            const totalSections = moduleJson.sections?.length || 0;
            const completedSections = moduleJson.sections?.filter((section: any) =>
                section.sectionProgresses?.length > 0 &&
                section.sectionProgresses[0].is_completed
            ).length || 0;
            const completionRatio = totalSections > 0
                ? Math.round((completedSections / (moduleJson?.min_required_sections || totalSections)) * 100)
                : 0;
            console.info("getSectionProgressReport moduleJson", JSON.stringify(moduleJson));
            // 4. Return a new object that includes the original data plus the new fields
            return {
                ...moduleJson, // Spread the existing module data
                learning_objective: moduleJson?.learning_objective ? JSON.parse(moduleJson.learning_objective) : [],
                key_takeaways: moduleJson?.key_takeaways ? JSON.parse(moduleJson.key_takeaways) : [],
                module_progress: completionRatio,
                // module_progress: completionRatio,  // Add the new completionRatio field
                total_sections: totalSections,    // Add the new totalSections field
                completed_sections: completedSections // Add the new completedSections field
            };
        });

        // courseModuleData?.forEach((module: any) => {
        //     module.sections?.forEach((section: any) => {
        //         if (!['text'].includes(section.type)) {
        //             section.source = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${section.source}`
        //         }
        //     });
        //     const moduleJson = module.toJSON();
        //     const totalSections = moduleJson?.sections?.length || 0;
        //     const completedSections = moduleJson?.sections?.filter((section: any) => 
        //         section.sectionProgresses && section.sectionProgresses.length > 0 && 
        //         section.sectionProgresses[0].is_completed
        //     ).length || 0;
        //     const completionRatio = totalSections > 0 
        //         ? Math.round((completedSections / totalSections) * 100) 
        //         : 0;
        //     module.completionRatio = completionRatio;
        //     module.totalSections = totalSections;
        //     module.completedSections = completedSections;
        // });
        console.info("gameModuleData completionRatio", JSON.stringify(courseModuleDataWithProgress));
        return {
            message: "Game Module fetched successfully",
            success: true,
            data: courseModuleDataWithProgress,
        };
    } catch (e) {
        console.error("Game Module Error getCourseModulesWithSections", e);
        const customLogData = {
            service_type: "course",
            type: "get_course_modules_with_sections_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module fetched failed",
            success: false,
            data: []
        };
    }
}

export const storeCourseModuleReview = async (courseModuleReview: CourseModuleReviewType, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                message: "User not found",
                success: false,
                data: []
            };
        }
        const review = await CourseModuleReview.create({
            ...(courseModuleReview.parent_id ? { parent_id: courseModuleReview.parent_id } : {}),
            module_id: courseModuleReview.module_id,
            user_id: user?.id,
            content: courseModuleReview.content,
            created_by: user?.id,
            updated_by: user?.id,
        }, { returning: true });
        const data = {
            ...review.get({ plain: true }),
            creator: {
                ...user,
                profile_url: getOptimizedImage(user?.profile_url),
            }
        }
        console.info("Game Module review stored successfully", JSON.stringify(review), JSON.stringify(data), JSON.stringify(user));
        return {
            message: "Game Module review stored successfully",
            success: true,
            data: data
        };
    } catch (e) {
        console.error("Game Module Error storeCourseModuleReview", e);
        const customLogData = {
            service_type: "course",
            type: "store_course_module_review_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module review stored failed",
            success: false,
        };
    }

}

export const updateCourseModuleReview = async (courseModuleReview: CourseModuleReviewType, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                message: "User not found",
                success: false,
                data: []
            };
        }
        const [_count, review] = await CourseModuleReview.update({
            content: courseModuleReview.content,
            updated_by: user?.id,
        }, {
            where: {
                id: courseModuleReview.id,
                user_id: user?.id,
            },
            returning: true,
        });
        console.info("Game Module review updated successfully", JSON.stringify(review));
        let data = {};
        if (review?.length > 0) {
            data = {
                ...review[0].get({ plain: true }),
                creator: {
                    ...user,
                    profile_url: getOptimizedImage(user?.profile_url),
                }
            }
        }
        return {
            message: "Game Module review updated successfully",
            success: true,
            data: data
        };
    } catch (e) {
        console.error("Game Module Error storeCourseModuleReview", e);
        const customLogData = {
            service_type: "course",
            type: "update_course_module_review_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module review updated failed",
            success: false,
        };
    }
}

export const deleteCourseModuleReview = async (id: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                message: "User not found",
                success: false,
                data: []
            };
        }
        await CourseModuleReview.destroy({
            where: {
                id: id,
                user_id: user?.id,

            }
        });
        console.info("Game Module review deleted successfully", id);
        return {
            message: "Game Module review deleted successfully",
            success: true,
            data: []
        };
    } catch (e) {
        console.error("Game Module Error deleteCourseModuleReview", e);
        const customLogData = {
            service_type: "course",
            type: "delete_course_module_review_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module review deleted failed",
            success: false,
            data: []
        };
    }
}

export const deleteCourseModuleReviewByAdmin = async (id: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                message: "User not found",
                success: false,
                data: []
            };
        }
        await CourseModuleReview.destroy({
            where: {
                id: id,
            }
        });
        console.info("Game Module review deleted successfully", id);
        return {
            message: "Game Module review deleted successfully",
            success: true,
            data: []
        };
    } catch (e) {
        console.error("Game Module Error deleteCourseModuleReview", e);
        const customLogData = {
            service_type: "course",
            type: "delete_course_module_review_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module review deleted failed",
            success: false,
            data: []
        };
    }
}

export const getCourseModuleReview = async ({ page = 1, pageSize = 10, parent_id, module_id, search, order }: GetCourseModuleReviewRequest, username: string) => {
    try {
        // const user = await Users.findOne({ where: { username } });
        // if (!user) {
        //     return {
        //         message: "User not found",
        //         success: false,
        //         data: []
        //     };
        // }
        let searchLower = search.toLowerCase();
        let review = await CourseModuleReview.findAndCountAll({
            attributes: {
                include: [
                    [
                        literal(`(
                    SELECT COUNT(*)
                    FROM ${CourseModuleReview.getTableName()} AS replies
                    WHERE replies.parent_id = "CourseModuleReview"."id" AND "replies"."deletedAt" IS NULL
                )`),
                        "reply_count"
                    ]
                ]
            },
            include: [
                {
                    model: Users,
                    as: 'creator',
                    attributes: [
                        'id', 'first_name', 'last_name',
                        'email', 'username', 'display_name',
                        'profile_url', 'about'
                    ],
                    required: true
                }
            ],
            where: {
                module_id: module_id,
                parent_id: {
                    [Op.eq]: parent_id || null
                },
                [Op.and]: [
                    searchLower
                        ? {
                            [Op.or]: [
                                where(fn("LOWER", col("CourseModuleReview.content")), {
                                    [Op.like]: `%${searchLower}%`,
                                }),
                                where(
                                    fn(
                                        "LOWER",
                                        fn(
                                            "concat",
                                            col("creator.first_name"),
                                            " ",
                                            col("creator.last_name")
                                        )
                                    ),
                                    {
                                        [Op.like]: `%${searchLower}%`,
                                    }
                                ),
                                where(fn("LOWER", col("creator.display_name")), {
                                    [Op.like]: `%${searchLower}%`,
                                }),
                                where(fn("LOWER", col("creator.email")), {
                                    [Op.like]: `%${searchLower}%`,
                                }),
                            ]
                        }
                        : {}
                ]
            },
            order: [["createdAt", order || "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            subQuery: false
        });
        console.info("Review", JSON.stringify(review));
        const data = review?.rows?.map((r) => {
            r = r.get({ plain: true });
            let creator = r?.creator;
            const profile = getOptimizedImage(creator?.profile_url);
            return {
                ...r,
                creator: {
                    ...creator,
                    profile_url: profile,
                }
            }
        });
        console.info("Game Module review fetched successfully", JSON.stringify(review), data);
        return {
            message: "Game Module review fetched successfully",
            success: true,
            data: data,
            page,
            total: review?.count,
            pageSize
        };
    } catch (e) {
        console.error("Game Module Error getCourseModuleReview", e);
        const customLogData = {
            service_type: "course",
            type: "get_course_module_review_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game Module review fetched failed",
            success: false,
            page,
            total: 0,
            pageSize,
            data: []
        };
    }
}
