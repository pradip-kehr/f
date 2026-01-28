import { col, fn, literal, Op, Sequelize, where } from "sequelize";
import { CourseInstructor } from "../../db/models/CourseInstructor";
import { Courses } from "../../db/models/Courses";
import { Category } from "../../db/models/Category";
import { CourseSubscribers } from "../../db/models/CourseSubscribers";
import { Users } from "../../db/models/Users";
import { CourseModules } from "../../db/models/CourseModules";
import { ModuleSections } from "../../db/models/ModuleSections";
import { SectionProgress } from "../../db/models/SectionProgress";
import { SystemSettingsLevel } from "../../db/models/SystemSettingsLevel";
import { SystemSettingsBadges } from "../../db/models/SystemSettingsBadges";
import { Titles } from "../../db/models/Titles";
import { ModuleConditions } from "../../db/models/ModuleConditions";
import { SystemSettingsXp } from "../../db/models/SystemSettingsXp";
import { SystemSettingsSubTitle } from "../../db/models/SystemSettingsSubTitle";
import { CourseProgress } from "../../db/models/CompletedCourses";
import { Roles } from "../../db/models/Role";
// import {
// CourseInstructor
// Courses
// Category
// CourseSubscribers
// Users
// CourseModules
// ModuleSections
// SectionProgress
// SystemSettingsLevel
// SystemSettingsBadges
// Titles
// ModuleConditions
// SystemSettingsXp
// SystemSettingsSubTitle
// CourseProgress
// Roles
// } from "../../models";

import { COURSE_STATUS, CreateCourseRequest, GetCourseAdminRequest, GetCourseRequest, GetCourseSubscribers, GetCourseUserRequest, saveGameShareCountReq, SUBSCRIBE_COURSE_STATUS } from "../models/course";
import { UpdateRequiredCoursesAdminRequest, uploadCourseImageReqest, UploadCourseVideoReq } from "./coursesType";
import { createBranchIOCourseDeepLink, getCourseThumbnailUrl, getOptimizedImage, getThumbnailUrlFromStreamUrl, PutSignedUrlFunction } from "../helper";
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import { getSectionReport } from "../courseProgress/courseprogress";
import { STARTER_LEVEL } from "../starterprograms/starterType";
import { sendMutipleNotification, } from "../pushNotification";
import { ERROR_LOG, STATUS } from "../comman/constance";
import { addCustomLog } from "../helper/addCustomeLog";
import { MODULE_METRICS, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
// import { UserGamificationHistory } from "../../models/UserGamificationHistory";
import { UserGamificationHistory } from "../../db/models/UserGamificationHistory";
import { CATEGORY_STATUS } from "../models/category";
import { BatchWriteCommand, PutCommand, PutCommandInput, } from "@aws-sdk/lib-dynamodb";
import { ddbDocClient } from "../helper/dynamodb-document-client";

const client = new SQSClient({});
const queueUrl = process.env.COURSE_BACKGROUND_QUEUE_URL!;

export const createCourse = async (course: CreateCourseRequest, username: string) => {
    try {

        const { id, title, description, category_id, is_active, level_id, badge_id, title_id, thumbnail, video_url, completion_message, instructor_ids } = course;
        const userData = await Users.findOne({
            where: { username: username },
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
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        if (id && user?.role?.role_name !== 'admin') {
            const update_course = await Courses.findOne({
                where: { id: id },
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
                    message: "You are not allowed to update this game",
                };

            }
        }
        // type CourseData = {
        //     id?: string;
        //     title?: string;
        //     description?: string;
        //     category_id?: string;
        //     name?: string;
        // }

        const courseDataPro = Courses.upsert({
            id,
            title,
            description,
            category_id,
            is_active: is_active || COURSE_STATUS.draft,
            level_id: level_id || null,
            badge_id: badge_id || null,
            title_id: title_id || null,
            thumbnail,
            ...(video_url ? { video_url } : {}),
            internal_process_status: video_url ? STATUS?.processing.value : STATUS.complete.value,
            created_by: user?.id,
            ...(!level_id ? {} : { level: null }),
            completion_message,
            ...(!id ? { created_by: user?.id } : {}),
            updated_by: user?.id,

        }, { returning: true });

        const deleteInstructorPro = !!id ? await CourseInstructor.destroy({
            where: {
                course_id: id,
            },
            force: true
        }) : Promise.resolve(true);
        const [courseData, _] = await Promise.all([courseDataPro, deleteInstructorPro]);
        console.info("courseData", courseData);
        if (instructor_ids && (!!id || courseData.length > 0)) {
            console.info("instructor_ids", instructor_ids, courseData[0].id);
            const instructors = await CourseInstructor.bulkCreate(instructor_ids?.map(instructor_id => ({
                course_id: id || courseData[0]?.id,
                user_id: instructor_id,
                created_by: user?.id,
            })));
            console.info("instructors", instructors);
        }

        return {
            message: `Game ${id ? "updated" : "created"} successfully`,
            success: true
        };
    } catch (error) {
        console.error("createCourse Error", error);
        const customLogData = {
            service_type: "createCourse",
            type: course?.id ? "course_update_failed" : "course_create_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: `unable ${course?.id ? "update" : "create"} game`,
        };
    }
};

export const getAllCourses = async ({ page = 1, pageSize = 10, search = "", category = "", status = "" }: GetCourseAdminRequest, username: string) => {
    try {
        const searchLower = search?.toLowerCase() || "";
        const userData = await Users.findOne({
            where: { username: username },
            attributes: ['id'],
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
        if (!user) {
            return {
                success: false,
                message: "User not found",
            }
        }
        const isAdmin = user?.role?.role_name === 'admin';
        const coursePromise = Courses.findAndCountAll({
            include: [
                {
                    model: Category,
                    as: 'category',
                    required: !!category,
                    attributes: ['id', 'title', 'description', 'status'],
                    where: category ? {
                        [Op.or]: [
                            where(fn("LOWER", col("category.title")), {
                                [Op.like]: `%${category.toLowerCase()}%`,
                            }),
                        ]
                    } : undefined,
                },
                {
                    model: Users,
                    as: 'creator',
                    required: false,
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username', 'display_name', 'profile_url'],
                },
                {
                    model: CourseModules,
                    as: 'course_modules',
                    required: false,
                    attributes: [],
                    where: {
                        status: { [Op.ne]: COURSE_STATUS.deleted },
                    },
                },
                {
                    model: CourseSubscribers,
                    as: 'subscribers',
                    required: false,
                    attributes: [],
                    where: {
                        status: { [Op.ne]: STATUS.deleted.value },
                    },
                },
                {
                    model: SystemSettingsLevel,
                    as: 'gamification_level',
                    required: false,
                    attributes: ['id', 'name'],
                },
                {
                    model: SystemSettingsBadges,
                    as: 'gamification_badge',
                    required: false,
                    attributes: ['id', 'title', 'image'],
                },
                {
                    model: Titles,
                    as: 'gamification_title',
                    required: false,
                    attributes: ['id', 'name'],
                },
                {
                    model: CourseInstructor,
                    as: 'instructors',
                    required: false,
                    attributes: ['user_id'],
                }
            ],
            where: {
                is_active: { [Op.ne]: COURSE_STATUS.deleted },
                ...(isAdmin ? {} : {
                    [Op.or]: [
                        { created_by: user?.id },
                        { '$instructors.user_id$': user?.id }
                    ]
                }),
                ...(status ? { is_active: status } : {}),
                ...(searchLower ? {
                    [Op.or]: [
                        where(fn("LOWER", col("Courses.title")), {
                            [Op.like]: `%${searchLower}%`
                        }),
                        where(fn("LOWER", col("Courses.description")), {
                            [Op.like]: `%${searchLower}%`
                        }),
                    ]
                } : {}),
            },
            attributes: {
                include: [
                    [fn("COUNT", literal("DISTINCT course_modules.id")), "moduleCount"],
                    [fn("COUNT", literal("DISTINCT subscribers.id")), "subscriberCount"]
                ]
            },
            subQuery: false,
            group: ["Courses.id", "category.id", "creator.id", "gamification_level.id", "gamification_badge.id", "gamification_title.id", "instructors.id"],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [["createdAt", "DESC"]],
        });
        const [{ count, rows: courseData }, courseStats] = await Promise.all([coursePromise, getCoursesCount(user)]);
        const data = [];
        console.info("courseData moduleCount", "count", JSON.stringify(count), "courseData", JSON.stringify(courseData));
        for (let i = 0; i < courseData?.length; i++) {
            const value: Courses = courseData[i].get({ plain: true });
            let video_url = value?.video_url ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${value?.video_url}` : "";
            const thumbnail = value?.thumbnail ? getCourseThumbnailUrl(value?.thumbnail || "") : getThumbnailUrlFromStreamUrl(video_url || "");
            if (value?.gamification_badge?.image) {
                value.gamification_badge.image = `${process.env.PROFILE_DOMAIN}/${value.gamification_badge.image}`;
            }
            const courseObject: any = {};
            if (value?.deep_link) {
                let json_deep_link = JSON.parse(value?.deep_link);
                if (json_deep_link.updated === false) {
                    console.info(json_deep_link, "JSON DEEP LINK when updated false");
                    courseObject.deep_link = json_deep_link.deep_link;
                } else {
                    // Generate New Deep Link
                    const promise = createBranchIOCourseDeepLink((user?.id as string), value?.id, "course", value?.title, thumbnail);
                    courseObject.deep_link_promise = promise;
                }
            } else {
                // Generate New Deep Link
                const promise = createBranchIOCourseDeepLink((user?.id as string), value?.id, "course", value?.title, thumbnail);
                courseObject.deep_link_promise = promise;
            }
            const instructors = value?.instructors?.map(instructor => instructor.user_id);
            data.push({
                ...value,
                ...courseObject,
                creator: {
                    ...value?.creator,
                    profile_url: getOptimizedImage(value?.creator?.profile_url),
                },
                thumbnail,
                video_url,
                module_count: value?.moduleCount,
                subscriber_count: value?.subscriberCount,
                is_subscribed: !!value?.subscribers?.length,
                instructor_ids: instructors,
            });
        }

        // Now, resolve all the promises we've stored on the data objects
        const promisesToResolve = data
            .filter(item => item.deep_link_promise)
            .map(item => item.deep_link_promise);

        if (promisesToResolve.length > 0) {
            const settledLinks: any[] = await Promise.allSettled(promisesToResolve);

            let promiseIndex = 0;
            for (const item of data) {
                if (item.deep_link_promise) {
                    const result = settledLinks[promiseIndex++];
                    if (result.status === 'fulfilled' && result.value.success) {
                        console.info(result, item.id, "RESULT of deep link promise");
                        item.deep_link = result.value.link;
                    }
                    delete item.deep_link_promise; // Clean up the temporary property
                }
            }
        }

        console.info("gameData ADMIN moduleCount", JSON.stringify(data), JSON.stringify(courseData));
        return {
            message: "Games fetched successfully",
            success: true,
            data: data,
            page,
            pageSize,
            total: count.length,
            course_stats: courseStats,
        };
    } catch (error) {
        console.error("gameData Error", error);
        const customLogData = {
            service_type: "getAllCourse",
            type: "courses_fetch_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Games fetched failed",
            success: false,
            data: [],
            page,
            pageSize,
            total: 0,
            course_stats: {
                active_count: 0,
                draft_count: 0,
                total_subscribers: 0,
            }
        }
    }
}

export function formatArrayString(inputArray: string[]): string[] {
    if (!Array.isArray(inputArray) || inputArray.length === 0) {
        console.info('Array is empty or not an array');
        return [];
    }

    const result = inputArray
        .flatMap(item => item.split(','))         // Split each string by comma
        .map(item => item.trim().toLowerCase())   // Trim and lowercase
        .filter(item => item !== '');             // Remove empty strings

    console.info("Formatted category array:", result);
    return result;
}

export const getCourses = async ({ page = 1, pageSize = 10, search = "", category = [], id = "", xp_start, xp_end, is_starter = false, is_completed }: GetCourseRequest, username: string) => {
    try {
        return await fetchAvailableCourses({ search, page, pageSize, xp_start, xp_end, category, is_completed, is_starter }, username);
        console.info("is_completed", is_completed);
        category = formatArrayString(category);
        console.info("category123", category);
        const user = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const searchLower = search?.toLowerCase() || "";
        const courseData = await Courses.findAll({
            include: [
                {
                    model: Category,
                    required: true,
                    as: 'category',
                    attributes: ['id', 'title', 'description', 'status'],
                    ...(!!category.length ? {
                        where: {
                            [Op.or]: [
                                ...(!!category.length ? [
                                    where(fn("LOWER", col("category.title")), {
                                        [Op.in]: category,
                                    }),
                                ] : []),
                            ]
                        }
                    } : {})
                },
                {
                    model: Users,
                    required: false,
                    as: 'creator',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username', 'display_name', 'profile_url', 'fcm_token', 'about', 'notification'],
                },
                {
                    model: CourseSubscribers,
                    as: 'subscribers',
                    required: is_completed == undefined ? false : true,
                    attributes: ["id"],
                    where: {
                        user_id: user?.id || null,
                    },
                },
                {
                    model: CourseModules,
                    as: 'course_modules',
                    required: false,
                    attributes: [],
                    where: {
                        status: COURSE_STATUS.active,
                    },
                },
                {
                    model: SystemSettingsLevel,
                    as: 'gamification_level',
                    required: false,
                    attributes: ['id', 'name'],
                },
                {
                    model: SystemSettingsBadges,
                    as: 'gamification_badge',
                    required: false,
                    attributes: ['id', 'title', 'image'],
                },
                {
                    model: Titles,
                    as: 'gamification_title',
                    required: false,
                    attributes: ['id', 'name'],
                }
            ],
            where: {
                ...(!!id ? {
                    id: id
                } : {}),
                is_active: COURSE_STATUS.active,
                ...(is_starter ? {
                    level: STARTER_LEVEL.member
                } : {}),
                ...(!is_starter ? {
                    [Op.or]: [
                        {
                            level: {
                                [Op.ne]: STARTER_LEVEL.member,
                            },
                        },
                        {
                            level: null,
                        },
                    ],
                } : {}),
                [Op.and]: [
                    (searchLower ? {
                        [Op.or]: [

                            where(fn("LOWER", col("Courses.title")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Courses.description")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                        ]
                    } : {})
                ],
                ...(xp_start != null && xp_end != null && xp_start != undefined && xp_end != undefined ? {
                    xp_required: {
                        [Op.between]: [xp_start, xp_end]
                    }
                } : {})
            },
            attributes: {
                include: [
                    [fn("COUNT", col("course_modules.id")), "moduleCount"]
                ]
            },
            subQuery: false,
            group: ["Courses.id", "category.id", "creator.id", 'subscribers.id', 'gamification_level.id', 'gamification_badge.id', 'gamification_title.id'],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            ...(is_starter ? {
                order: [["required_order", "ASC"]],
            } : {
                order: [["createdAt", "DESC"]],
            }),
        });
        const data: any[] = [];
        console.info("courseData", courseData);
        for (let i = 0; i < courseData?.length; i++) {
            const value: any = courseData[i].get({ plain: true });
            const video_url = value?.video_url ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${value?.video_url}` : "";
            const thumbnail = value?.thumbnail ? getCourseThumbnailUrl(value?.thumbnail || "") : getThumbnailUrlFromStreamUrl(video_url || "");
            const report: any = await getSectionReport(value.id, user?.id || "");
            let totalRatio = 0;
            let completionRatio = 0;
            let earned_xp = 0
            if (value?.gamification_badge?.image) {
                value.gamification_badge.image = `${process.env.PROFILE_DOMAIN}/${value.gamification_badge.image}`;
            }
            const courseObject: any = {};
            if (value?.deep_link) {
                let json_deep_link = JSON.parse(value?.deep_link);
                if (json_deep_link.updated === false) {
                    console.info(json_deep_link, "JSON DEEP LINK when updated false");
                    courseObject.deep_link = json_deep_link.deep_link;
                } else {
                    // Generate New Deep Link
                    const promise = createBranchIOCourseDeepLink((user?.id as string), value?.id, "course", value?.title, thumbnail);
                    courseObject.deep_link_promise = promise;
                }
            } else {
                // Generate New Deep Link
                const promise = createBranchIOCourseDeepLink((user?.id as string), value?.id, "course", value?.title, thumbnail);
                courseObject.deep_link_promise = promise;
            }
            if (report) {
                for (const reportData of report) {
                    totalRatio += reportData.completionRatio;
                    earned_xp += reportData.earned_xp;
                }
                completionRatio = totalRatio > 0 ? Math.round((totalRatio / report.length)) : 0;
            }

            console.info(courseObject, `COURSE OBJECT ${courseObject.id}`);

            if (is_completed == undefined) {
                data.push({
                    ...value,
                    ...courseObject,
                    creator: {
                        ...value?.creator,
                        profile_url: getOptimizedImage(value?.creator?.profile_url),
                    },
                    thumbnail,
                    video_url,
                    module_count: value?.moduleCount,
                    course_progress: completionRatio,
                    earned_xp,
                    is_subscribed: !!value?.subscribers?.length,
                    is_disabled: is_starter,
                });
            } else {
                if (is_completed && completionRatio >= 100) {
                    data.push({
                        ...value,
                        ...courseObject,
                        creator: {
                            ...value?.creator,
                            profile_url: getOptimizedImage(value?.creator?.profile_url),
                        },
                        thumbnail,
                        module_count: value?.moduleCount,
                        course_progress: completionRatio,
                        earned_xp,
                        is_subscribed: !!value?.subscribers?.length,
                        is_disabled: is_starter,
                    });
                } else if (!is_completed && completionRatio < 100) {
                    data.push({
                        ...value,
                        ...courseObject,
                        creator: {
                            ...value?.creator,
                            profile_url: getOptimizedImage(value?.creator?.profile_url),
                        },
                        thumbnail,
                        module_count: value?.moduleCount,
                        course_progress: completionRatio,
                        earned_xp,
                        is_subscribed: !!value?.subscribers?.length,
                        is_disabled: is_starter,
                    });
                }
            }

        }
        console.info("gameData 123", JSON.stringify(data), JSON.stringify(courseData));

        // Now, resolve all the promises we've stored on the data objects
        const promisesToResolve = data
            .filter(item => item.deep_link_promise)
            .map(item => item.deep_link_promise);

        if (promisesToResolve.length > 0) {
            const settledLinks: any[] = await Promise.allSettled(promisesToResolve);

            let promiseIndex = 0;
            for (const item of data) {
                if (item?.deep_link_promise) {
                    const result = settledLinks[promiseIndex++];
                    if (result.status === 'fulfilled' && result.value.success) {
                        console.info(result, item.id, "RESULT of deep link promise");
                        item.deep_link = result.value.link;
                    }
                    delete item.deep_link_promise; // Clean up the temporary property
                }
            }
        }

        //Now apply parent-child enable/disable logic
        if (is_starter) {
            const dataMap = new Map(data.map(item => [String(item.id), item]));
            for (const item of data) {
                if (!item.parent_id) {
                    item.is_disabled = false;
                } else {
                    const parent = dataMap.get(String(item.parent_id));
                    item.is_disabled = !(parent && parent.course_progress === 100);
                }
            }
        }
        console.info("gameData Starter", JSON.stringify(data));

        return {
            message: "Games fetched successfully",
            success: true,
            data: data,
            page,
            pageSize
        };
    } catch (error) {
        console.error("gameData Error", error);
        return {
            message: "Games fetched failed",
            success: false,
            data: [],
            page,
            pageSize
        };
    }
};

export const getCategoryList = async (username: string) => {
    try {
        const categoryData = await Category.findAll({
            where: {
                status: CATEGORY_STATUS.ACTIVE
            }
        });

        console.info("getCategoryList -->", JSON.stringify(categoryData));
        return {
            message: "Category fetched successfully",
            success: true,
            data: categoryData
        };
    } catch (e) {
        console.error("categoryData", e);
        const customLogData = {
            service_type: "getCategoryList",
            type: "courses_category_fetch_failed",
            data: [],
            error: e,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Category fetched failed",
            success: false,
            data: []
        };
    }
}

export const uploadCourseImages = async (uploadCourseImageReq: uploadCourseImageReqest, username: string) => {
    const { file_extension, hash } = uploadCourseImageReq;
    try {
        const key = `courses/original/${Date.now()}.${file_extension}`;
        const signedUrl = await PutSignedUrlFunction({
            Bucket: process.env.FISLL_ASSETS_BUCKET!,
            Key: key,
            Expires: 3600,
            ContentType: `image/${file_extension}`,
            ContentMD5: hash
        });
        return { signedUrl, file_path: key };
    } catch (error) {
        console.error("Upload signed URL generation failed", error);
        const customLogData = {
            service_type: "uploadCourseImages",
            type: "courses_upload_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { signedUrl: "" };
    }
}

export const uploadCourseIntroVideo = async (req: UploadCourseVideoReq, username: string) => {
    const { file_extension, hash } = req;
    try {
        const key = `intro-course/${Date.now()}.${file_extension}`;
        const signedUrl = await PutSignedUrlFunction({
            Bucket: process.env.FISLL_VIDEO_BUCKET!,
            Key: key,
            Expires: 3600,
            ContentType: `video/${file_extension}`,
            ContentMD5: hash
        });
        return { signedUrl, file_path: key };
    } catch (error) {
        console.error("Upload signed URL generation failed for game intro video", error);
        const customLogData = {
            service_type: "uploadCourseIntroVideo",
            type: "courses_upload_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { signedUrl: "" };
    }
}

export const subscribeCourse = async (courseId: string, username: string) => {
    try {
        const userPro = Users.findOne({ where: { username: username }, attributes: ['id', 'xp_points'] });

        const coursePro = Courses.findOne({ where: { id: courseId }, attributes: ['id', 'xp_required'] });
        const [userData, course] = await Promise.all([userPro, coursePro]);
        const user = userData?.toJSON()
        if (!course) {
            return {
                success: false,
                message: "Game not found",
            };
        }
        // if (course.xp_required > (user?.xp_points || 0)) {
        //     return {
        //         success: false,
        //         message: "user doesn't have required xp to subscribe this game",
        //     };
        // }
        const existingCourseSubscriber = await CourseSubscribers.findOne({
            where: {
                course_id: courseId,
                user_id: user?.id,
            },
        });
        if (existingCourseSubscriber && existingCourseSubscriber?.status === SUBSCRIBE_COURSE_STATUS.ACTIVE) {
            return {
                success: false,
                message: "user already subscribed this game",
            };
        }
        const courseSubscriber = !!existingCourseSubscriber ? CourseSubscribers.update({
            status: SUBSCRIBE_COURSE_STATUS.ACTIVE
        }, {
            where: {
                course_id: courseId,
                user_id: user?.id,
            }
        }) : CourseSubscribers.create({
            course_id: courseId,
            user_id: user?.id,
        });
        // const updatedcoursesubscriber = Courses.increment("subscriber_count", {
        //     by: 1,
        //     where: { id: course?.id },
        // });
        const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
        console.info("gamificationLevelQueueUrl ", gamificationLevelQueueUrl);
        const gamificationLevelCommand = new SendMessageCommand({
            MessageBody: JSON.stringify({
                event: "SUBSCRIBE_COURSE",
                version: "1.0",
                occurredAt: new Date().toISOString(),
                course_id: courseId,
                user_id: user?.id,
                type: SYSTEM_SETTINGS_TYPES.LEVELS,
                module: MODULE_METRICS.courses.key,
                metric: MODULE_METRICS.courses.metrics.subscribed.key,
            }),
            QueueUrl: gamificationLevelQueueUrl,
        });
        const gamificationLevelRes = await client.send(gamificationLevelCommand);
        console.info("gamificationLevelRes ", gamificationLevelRes);

        console.info("subcribe coursed queue called............")
        const [courseSubscriberData] = await Promise.all([courseSubscriber]);
        console.info(queueUrl, "queueUrl f", new Date().getTime());
        const command = new SendMessageCommand({
            QueueUrl: queueUrl,
            MessageBody: JSON.stringify({
                data: {
                    courseId,
                    event: "SUBSCRIBE_COURSE_COUNT",
                    version: "1.0",
                    occurredAt: new Date().toISOString(),
                }, functionName: "subscribeCourse"
            }),
        });
        const res = await client.send(command);
        console.info(queueUrl, "queueUrl s", new Date().getTime());
        console.info("courseSubscriberData", JSON.stringify(courseSubscriberData), res);

        const userActivityCommand = new SendMessageCommand({
            QueueUrl: queueUrl,
            MessageBody: JSON.stringify({
                data: {
                    courseId,
                    username,
                    event: "USER_ACTIVITY",
                    version: "1.0",
                    occurredAt: new Date().toISOString(),
                }, functionName: "userActivity"
            }),
        });
        const userActivityRes = await client.send(userActivityCommand);

        return {
            success: true,
            message: "Game subscribed successfully",
        };
    } catch (error) {
        console.error("courseSubscriberData Error", error);
        const customLogData = {
            service_type: "subscribeCourse",
            type: "comment_created",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Game subscribed failed",
        };
    }
};

export const unsubscribeCourse = async (courseId: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const user = userData?.toJSON()
        const unsubscribeCoursePro = await CourseSubscribers.update({
            status: SUBSCRIBE_COURSE_STATUS.INACTIVE
        }, {
            where: {
                course_id: courseId,
                user_id: user?.id,
                status: SUBSCRIBE_COURSE_STATUS.ACTIVE
            }
        })
        if (unsubscribeCoursePro?.[0] > 0) {
            const command = new SendMessageCommand({
                QueueUrl: queueUrl,
                MessageBody: JSON.stringify({
                    data: {
                        courseId,
                        event: "UNSUBSCRIBE_COURSE_COUNT",
                        version: "1.0",
                        occurredAt: new Date().toISOString(),
                    }, functionName: "unsubscribeCourse",
                }),
            });
            await client.send(command);
            //     const decrementCountPro = await Courses.decrement("subscriber_count", {
            //         by: 1,
            //         where: { id: courseId },
            //     });
            //     console.log("unsubscribeCourse decrementCountPro", JSON.stringify(decrementCountPro))
        }

        return {
            success: true,
            message: "Game unsubscribed successfully",
        };
    } catch (error) {
        console.error("unsubscribeCourse Error", error);
        const customLogData = {
            service_type: "unsubscribeCourse",
            type: "courses_unsubscribe_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Game unsubscribed failed",
        };
    }
}

export const getCoursesCount = async (user: Users) => {
    try {
        const isAdmin = user?.role?.role_name === 'admin';
        const counts = await Courses.findOne({
            attributes: [
                [fn('SUM', literal(`CASE WHEN is_active= '${COURSE_STATUS.active}' THEN 1 ELSE 0 END`)), 'active_count'],
                [fn('SUM', literal(`CASE WHEN is_active= '${COURSE_STATUS.draft}' THEN 1 ELSE 0 END`)), 'draft_count'],
                [fn('SUM', col('subscriber_count')), 'total_subscribers'],
            ],
            include: [
                {
                    model: CourseInstructor,
                    as: 'instructors',
                    required: false,
                    attributes: ['user_id'],
                }
            ],
            where: {
                is_active: { [Op.ne]: COURSE_STATUS.deleted },
                ...(isAdmin ? {} : {
                    [Op.or]: [
                        { created_by: user?.id },
                        { '$instructors.user_id$': user?.id }
                    ]
                }),
            },
            raw: true,
        });
        console.info("counts", JSON.stringify(counts));
        return {
            active_count: counts?.active_count,
            draft_count: counts?.draft_count,
            total_subscribers: counts?.total_subscribers,
        }
    } catch (error) {
        console.error("counts Error", error);
        return {
            active_count: 0,
            draft_count: 0,
            total_subscribers: 0,
        }
    }

}

export const deleteCourse = async (id: string, username: string) => {
    try {
        const userData = await Users.findOne({
            where: { username: username },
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
        const isAdmin = user?.role?.role_name === 'admin';
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        if (!isAdmin) {
            const update_course = await Courses.findOne({
                where: { id: id },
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
                    message: "You are not allowed to delete this game",
                };

            }
        }
        const courseData = await Courses.update({
            is_active: COURSE_STATUS.deleted,
            deletedAt: new Date(),
        }, {
            where: { id: id }
        })
        console.info("gamedeleteData", courseData);
        return {
            message: `Game deleted successfully`,
            success: true
        };
    } catch (error) {
        console.error("deleteGame Error", error);
        const customLogData = {
            service_type: "deleteCourse",
            type: "courses_delete_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: `unable to delete game ${id}`,
        };
    }
}

export const getCourseById = async (id: string, username: string) => {
    try {
        // Get Current User Details by username
        const userData = await Users.findOne({ where: { username: username } });
        const current_user = userData?.toJSON()
        if (!current_user) {
            return {
                success: false,
                message: "User not found",
                data: [],
            }
        }

        let courseData = await Courses.findOne({
            include: [
                {
                    model: Category,
                    as: 'category',
                    required: false,
                    attributes: ['id', 'title', 'description', 'status'],
                },
                {
                    model: CourseSubscribers,
                    as: 'subscribers',
                    required: false,
                    attributes: ["id"],
                    where: {
                        user_id: current_user?.id || null,
                    },
                },
                {
                    model: Users,
                    as: 'creator',
                    required: false,
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username', 'display_name', 'profile_url'],
                },
                {
                    model: SystemSettingsLevel,
                    as: 'gamification_level',
                    required: false,
                    attributes: ['id', 'name']
                },
                {
                    model: SystemSettingsBadges,
                    as: 'gamification_badge',
                    required: false,
                    attributes: ['id', 'title', 'image']
                },
                {
                    model: Titles,
                    as: 'gamification_title',
                    required: false,
                    attributes: ['id', 'name']
                },
                {
                    model: CourseInstructor,
                    as: 'instructors',
                    required: false,
                    attributes: ["id", "user_id", "course_id"],
                    include: [
                        {
                            model: Users,
                            as: 'instructor',
                            required: false,
                            attributes: ['id', 'first_name', 'last_name', 'email', 'username', 'display_name', 'profile_url', 'about',],
                        },
                    ],
                }

            ],
            where: {
                id: id,
                is_active: { [Op.ne]: STATUS.deleted.value },
            },
            // raw: true,
            // nest: true,
        });
        courseData = courseData?.get({ plain: true });
        console.info("getCourseById raw1", JSON.stringify(courseData));

        let video_url = courseData?.video_url ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${courseData?.video_url}` : "";
        const thumbnail = courseData?.thumbnail ? getCourseThumbnailUrl(courseData?.thumbnail || "") : getThumbnailUrlFromStreamUrl(video_url || "");
        if (courseData?.gamification_badge?.image) {
            courseData.gamification_badge.image = `${process.env.PROFILE_DOMAIN}/${courseData.gamification_badge.image}`;
        }

        // Check for the deep link & if not then generate new one.
        let deepLink;
        if (courseData?.deep_link) {
            console.info("GameData Deep Link in String Format -->", courseData?.deep_link);
            const json_deep_link = JSON.parse(courseData?.deep_link);
            console.info("GameData Deep Link in Json Format -->", json_deep_link);
            if (json_deep_link.updated === false) {
                deepLink = json_deep_link.deep_link;
            } else {
                // generate a new deep link url
                try {
                    const { link } = await createBranchIOCourseDeepLink(current_user?.id, courseData?.id, "course", courseData?.title, thumbnail);
                    deepLink = link;
                    console.info("createCourseDeepLink done", courseData?.id, link);
                } catch (error) {
                    deepLink = "";
                    console.error("createCourseDeepLink Error", error);
                }
            }
        } else {
            // Generate new Deep link url
            try {
                const { link } = await createBranchIOCourseDeepLink(current_user?.id, courseData?.id || "", "course", courseData?.title, thumbnail);
                deepLink = link;
                console.info("createGameDeepLink done", courseData?.id, link);
            } catch (error) {
                deepLink = "";
                console.error("createGameDeepLink Error", error);
            }
        }

        // Get Current User's Gamification History by user id
        const current_user_gamification_history = await UserGamificationHistory.findAll({
            where: {
                user_id: current_user.id,
            },
            raw: true,
        });

        const user_eligibility = {
            ...(courseData?.gamification_level?.id && {
                level: {
                    id: courseData?.gamification_level?.id,
                    name: courseData?.gamification_level?.name || "",
                    is_completed: current_user_gamification_history.some(history => history.type_id === courseData?.gamification_level?.id) as boolean,
                    text: `User needs to complete level '${courseData?.gamification_level?.name}'` as string
                }
            }),
            ...(courseData?.gamification_badge?.id && {
                badge: {
                    id: courseData?.gamification_badge?.id,
                    title: courseData?.gamification_badge?.title || "",
                    image: courseData?.gamification_badge?.image || "",
                    is_completed: current_user_gamification_history.some(history => history.type_id === courseData?.gamification_badge?.id) as boolean,
                    text: `User needs to achieve badge '${courseData?.gamification_badge?.title}'` as string
                }
            }),
            ...(courseData?.gamification_title?.id && {
                title: {
                    id: courseData?.gamification_title?.id,
                    name: courseData?.gamification_title?.name || "",
                    is_completed: current_user_gamification_history.some(history => history.type_id === courseData?.gamification_title?.id) as boolean,
                    text: `User needs to achieve title '${courseData?.gamification_title?.name}'` as string
                }
            }),
        }

        const instructors = courseData?.instructors?.map(instructorData => ({
            ...instructorData.instructor,
            profile_url: instructorData.instructor.profile_url ? getOptimizedImage(instructorData.instructor.profile_url) : "",
            instructor_id: instructorData.id,
        }));

        const data = {
            ...courseData,
            creator: {
                ...courseData?.creator,
                profile_url: getOptimizedImage(courseData?.creator?.profile_url),
            },
            user_eligibility,
            thumbnail,
            video_url,
            deep_link: deepLink,
            is_subscribed: !!courseData?.subscribers?.length,
            instructors,
            instructor_ids: instructors?.map(instructor => instructor.id) || [],
        };
        // await getCourseModuleStats(id);
        console.info("getCourseById", JSON.stringify(data), JSON.stringify(courseData));
        return {
            message: "Game fetched successfully",
            success: true,
            data
        };
    } catch (error) {
        console.error("getCourseById Error", error);
        const customLogData = {
            service_type: "getCourseById",
            type: "courses_fetch_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Game fetched failed",
            success: false,
            data: [],
        };
    }
}

export const getCourseModuleStats = async (courseId: string) => {
    try {
        const courseModuleStats = await CourseModules.findAll({
            where: {
                id: courseId,
            },
            include: [
                {
                    model: ModuleSections,
                    as: 'sections',
                    required: true,
                    attributes: [],
                    where: {
                        status: COURSE_STATUS.active,
                    },
                },
            ],
            attributes: [
                [
                    fn(
                        'SUM',
                        literal(`CASE WHEN "CourseModules"."status" = '${COURSE_STATUS.active}' THEN 1 ELSE 0 END`)
                    ),
                    'active_count',
                ],
                [fn('SUM', literal(`CAST("CourseModules"."xp" AS float)`)), 'total_xp'],
                [fn('COUNT', col('sections.id')), 'total_sections'],
            ],
            group: ['CourseModules.id'],
            raw: true,
        });
        console.info("courseModuleStats", JSON.stringify(courseModuleStats));
        return {
            active_count: 0,
            total_xp: 0,
        }
    } catch (error) {
        console.error("courseModuleStats Error", error);
        return {
            active_count: 0,
            draft_count: 0,
            total_subscribers: 0,
        }
    }

}

export const updateRequiredCoursesAdmin = async (updateRequiredCoursesAdminReq: UpdateRequiredCoursesAdminRequest[], username?: string) => {
    try {
        // const title = await Titles.findOne({
        //     order: [['order', 'ASC']],
        // });
        const promises = updateRequiredCoursesAdminReq.map(async (item: UpdateRequiredCoursesAdminRequest) => {
            return Courses.update({
                required_order: item.required_order,
                level: item.level || null,
                title_id: null,
                // title_id: item?.level ? title?.id || null : null,
                parent_id: item.parent_id || null,
                updatedAt: new Date(),
            }, {
                where: { id: item.id },
                returning: true,
            })
        })
        const courses = await Promise.all(promises).then(arr => arr.map(item => item[0]));
        console.info("courses", JSON.stringify(courses));
        return {
            success: true,
            message: "New User Required Games updated successfully",
        };
    } catch (error) {
        console.error("updateRequiredCoursesAdmin Error", error);
        const customLogData = {
            service_type: "updateRequiredCoursesAdmin",
            type: "update_required_courses_admin_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "New User Required Games updated failed",
        };
    }
}

export const getRequiredCoursesAdmin = async (username?: string) => {
    try {
        const coursePromise = Courses.findAll({
            include: [
                {
                    model: Category,
                    as: 'category',
                    required: true,
                    attributes: ['id', 'title', 'description', 'status'],
                },
                {
                    model: Users,
                    as: 'creator',
                    required: false,
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username', 'display_name', 'profile_url'],
                },
            ],
            where: {
                is_active: COURSE_STATUS.active,
                level: STARTER_LEVEL.member,
            },
            order: [["required_order", "ASC"]],
        });
        const courseData = await coursePromise;
        const data = [];
        for (let i = 0; i < courseData?.length; i++) {
            const value: any = courseData[i].get({ plain: true });
            const thumbnail = getCourseThumbnailUrl(value?.thumbnail || "");
            data.push({
                ...value,
                creator: {
                    ...value?.creator,
                    profile_url: getOptimizedImage(value?.creator?.profile_url),
                },
                thumbnail,
                is_subscribed: !!value?.subscribers?.length,
            });
        }
        console.info("Required courseData", JSON.stringify(data), JSON.stringify(courseData));
        return {
            message: "New User Required Games fetched successfully",
            success: true,
            data: data,
        };
    } catch (error) {
        console.error("getRequiredCoursesAdmin Error", error);
        const customLogData = {
            service_type: "getRequiredCoursesAdmin",
            type: "get_required_courses_admin_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "New User Required Games fetched failed",
        };
    }
}

export const getInCompleteCourseUsers = async (courseId: string, section_id: string, username?: string) => {
    try {
        const users = await CourseSubscribers.findAll({
            attributes: [
                "id",
                "course_id",
                "user_id",
                "status",
                "createdAt",
                "updatedAt",
            ],
            include: [
                {
                    model: Users,
                    as: "user",
                    attributes: [
                        "id",
                        "first_name",
                        "last_name",
                        "email",
                        "username",
                        "display_name",
                        "profile_url",
                        "fcm_token"
                    ],
                },
                {
                    model: Courses,
                    as: "course",
                    required: false,
                    attributes: ["title"],
                    include: [
                        {
                            model: CourseModules,
                            as: "course_modules",
                            required: false,
                            attributes: ['id'],
                            include: [
                                {
                                    model: ModuleSections,
                                    as: "sections",
                                    required: false,
                                    attributes: [],
                                    where: {
                                        id: section_id,
                                    },
                                    include: [
                                        {
                                            model: SectionProgress,
                                            as: "sectionProgresses",
                                            required: false,
                                            attributes: [],
                                            where: {
                                                deletedAt: null,
                                                user_id: { [Op.col]: "CourseSubscribers.user_id" },
                                            },
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
            where: {
                course_id: courseId,
            },
            group: ["CourseSubscribers.id", "user.id", "course.id", "course->course_modules.id"],
            having: Sequelize.literal(`
                COUNT("course->course_modules->sections->sectionProgresses"."id") = 0
                OR SUM(
                  CASE WHEN "course->course_modules->sections->sectionProgresses"."is_completed" = false THEN 1 ELSE 0 END
                ) > 0
             `),
            subQuery: false,
        });
        console.info("getInCompleteCourseUsers core", JSON.stringify(users));
        const data = [];
        for (let i = 0; i < users?.length; i++) {
            const value: any = users[i].get({ plain: true });
            const module_id = value?.course?.course_modules?.[0]?.id || "";
            data.push({
                ...value,
                course_title: value?.course?.title,
                module_id: module_id,
                subscription_id: value?.id,
                id: value?.user?.id,
                first_name: value?.user?.first_name,
                last_name: value?.user?.last_name,
                email: value?.user?.email,
                username: value?.user?.username,
                display_name: value?.user?.display_name,
                profile_url: getOptimizedImage(value?.user?.profile_url),
                fcm_token: value?.user?.fcm_token
            });
        }
        console.info("getInCompleteCourseUsers", data, JSON.stringify(users));
        return {
            message: "Games users fetched successfully",
            success: true,
            data: data,
        };
    } catch (error) {
        console.error("getInCompleteCourseUsers Error", error);
        const customLogData = {
            service_type: "getInCompleteCourseUsers",
            type: "get_in_complete_course_users_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            data: [],
            success: false,
            message: "Games users fetched failed",
        };
    }
}

export const sendNotificationForCourseMeeting = async (courseId: string, section_id: string, username: string) => {
    try {
        const courseSubscription = await getInCompleteCourseUsers(courseId, section_id);
        if (!courseSubscription?.success) {
            throw new Error("Failed to fetch game subscribers");
        }
        const firebaseToken = courseSubscription?.data?.map(user => user.fcm_token);
        const course = courseSubscription?.data?.length > 0 ? courseSubscription?.data[0] : undefined;
        const title = `FISLL Meeting`;
        const body = `The meeting has been scheduled. Please check the new time.`;
        await sendMutipleNotification({
            firebaseToken: firebaseToken,
            title,
            body,
            extra: {
                type: 'meeting',
                courseId: courseId,
                sectionId: section_id,
                moduleId: course?.module_id,
            },
        });
        const tableName = process.env.NOTIFICATIONS_TABLE_NAME || "";
        const MAX_BATCH_SIZE = 25;
        console.info("sendNotificationToCourseSubscribers users", courseSubscription, tableName);
        for (let i = 0; i < courseSubscription?.data?.length; i += MAX_BATCH_SIZE) {
            const batch = courseSubscription?.data?.slice(i, i + MAX_BATCH_SIZE);
            const putRequests = batch.map((user) => ({
                PutRequest: {
                    Item: {
                        pk: `USER#${user.id}`,
                        sk: Date.now(),
                        title,
                        message: body,
                        course_id: courseId,
                        section_id: section_id,
                        type: "course",
                        status: "unread",
                        created_at: new Date().toISOString(),
                    },
                },
            }));

            const params = {
                RequestItems: {
                    [tableName]: putRequests,
                },
                ReturnConsumedCapacity: "TOTAL" as const,
                ReturnItemCollectionMetrics: "SIZE" as const,
            };

            let response = await ddbDocClient.send(new BatchWriteCommand(params));
            let unprocessed = response?.UnprocessedItems;
            console.error("failed to store notifications Error", unprocessed);
        }
        console.info("sendNotificationToCourseSubscribers users", courseSubscription);
        return {
            success: true,
            message: "Notification sent successfully to game subscribers.",
        };
    } catch (error) {
        console.error("sendNotificationToCourseSubscribers Error", error);
        const customLogData = {
            service_type: "sendNotificationToCourseSubscribers",
            type: "send_notification_for_course_meeting_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "An error occurred while sending notification to game subscribers.",
        };
    }
}

export const getStarterCourses = async ({ page = 1, pageSize = 10, search = "", category = [], id = "", xp_start = 0, xp_end = 0 }: GetCourseRequest, username: string) => {
    try {
        category = formatArrayString(category);
        console.info("category123", category);
        const userData = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const user = userData?.toJSON()
        const searchLower = search?.toLowerCase() || "";
        const courseData = await Courses.findAll({
            include: [
                {
                    model: Category,
                    required: true,
                    as: 'category',
                    attributes: ['id', 'title', 'description', 'status'],
                    ...(!!category.length ? {
                        where: {
                            [Op.or]: [
                                ...(!!category.length ? [
                                    where(fn("LOWER", col("category.title")), {
                                        [Op.in]: category,
                                    }),
                                ] : []),
                            ]
                        }
                    } : {})
                },
                {
                    model: Users,
                    required: false,
                    as: 'creator',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username', 'display_name', 'profile_url'],
                },
                {
                    model: CourseSubscribers,
                    as: 'subscribers',
                    required: false,
                    attributes: ["id"],
                    where: {
                        user_id: user?.id || null,
                    },
                },
                {
                    model: CourseModules,
                    as: 'course_modules',
                    required: false,
                    attributes: [],
                    where: {
                        status: COURSE_STATUS.active,
                    },
                },
            ],
            where: {
                ...(!!id ? {
                    id: id
                } : {}),
                is_active: COURSE_STATUS.active,
                level: STARTER_LEVEL.member,
                [Op.and]: [
                    (searchLower ? {
                        [Op.or]: [

                            where(fn("LOWER", col("Courses.title")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Courses.description")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                        ]
                    } : {})
                ],
                ...(xp_start || xp_end ? {
                    xp_required: {
                        [Op.between]: [xp_start, xp_end]
                    }
                } : {})
            },
            attributes: {
                include: [
                    [fn("COUNT", col("course_modules.id")), "moduleCount"]
                ]
            },
            subQuery: false,
            group: ["Courses.id", "category.id", "creator.id", 'subscribers.id'],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [["required_order", "ASC"]],

        });
        const data = [];
        console.info("courseStarterData", courseData);
        for (let i = 0; i < courseData?.length; i++) {
            const value: any = courseData[i].get({ plain: true });
            const thumbnail = getCourseThumbnailUrl(value?.thumbnail || "");
            const report: any = await getSectionReport(value.id, user?.id || "");
            let totalRatio = 0;
            let completionRatio = 0;
            let earned_xp = 0
            if (report) {
                for (const reportData of report) {
                    totalRatio += reportData.completionRatio;
                    earned_xp += reportData.earned_xp;
                }
                completionRatio = totalRatio > 0 ? Math.round((totalRatio / report.length)) : 0;
            }
            data.push({
                ...value,
                creator: {
                    ...value?.creator,
                    profile_url: getOptimizedImage(value?.creator?.profile_url),
                },
                thumbnail,
                module_count: value?.moduleCount,
                course_progress: completionRatio,
                earned_xp,
                is_subscribed: !!value?.subscribers?.length,
                is_disabled: true,
            });
        }
        //Now apply parent-child enable/disable logic
        const dataMap = new Map(data.map(item => [String(item.id), item]));

        for (const item of data) {
            if (!item.parent_id) {
                item.is_disabled = false;
            } else {
                const parent = dataMap.get(String(item.parent_id));
                item.is_disabled = !(parent && parent.course_progress === 100);
            }
        }

        console.info("courseStarterData", JSON.stringify(data), JSON.stringify(courseData));
        return {
            message: "Games fetched successfully",
            success: true,
            data: data,
            page,
            pageSize
        };
    } catch (error) {
        console.error("courseData Error", error);
        const customLogData = {
            service_type: "getCourseStarter",
            type: "courses_starter_fetch_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Games fetched failed",
            success: false,
            data: [],
            page,
            pageSize
        };
    }
}

export const getUserCoursesAdmin = async ({ is_starter = false, user_id }: GetCourseUserRequest, username: string) => {
    try {
        // console.log("is_completed", is_completed);
        // category = formatArrayString(category);        
        const courseData = await Courses.findAll({
            include: [
                {
                    model: Users,
                    required: false,
                    as: 'creator',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username', 'display_name', 'profile_url', 'fcm_token', 'about', 'notification'],
                },
                {
                    model: CourseSubscribers,
                    as: 'subscribers',
                    required: true,
                    attributes: ["id"],
                    where: {
                        user_id: user_id,
                    },
                },
                {
                    model: CourseModules,
                    as: 'course_modules',
                    required: false,
                    attributes: [],
                    where: {
                        status: COURSE_STATUS.active,
                    },
                },
            ],
            where: {
                is_active: COURSE_STATUS.active,
            },
            attributes: {
                include: [
                    [fn("COUNT", col("course_modules.id")), "moduleCount"]
                ]
            },
            subQuery: false,
            group: ["Courses.id", "creator.id", 'subscribers.id'],
            ...(is_starter ? {
                order: [["required_order", "ASC"]],
            } : {
                order: [["createdAt", "DESC"]],
            }),
        });
        const data = [];
        console.info("getUserCourses Admin New", courseData);
        for (let i = 0; i < courseData?.length; i++) {
            const value: any = courseData[i].get({ plain: true });
            const thumbnail = getCourseThumbnailUrl(value?.thumbnail || "");
            const video_url = value?.video_url ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${value?.video_url}` : "";
            const report: any = await getSectionReport(value.id, user_id || "");
            let totalRatio = 0;
            let completionRatio = 0;
            let earned_xp = 0
            if (report) {
                for (const reportData of report) {
                    totalRatio += reportData.completionRatio;
                    earned_xp += reportData.earned_xp;
                }
                completionRatio = totalRatio > 0 ? Math.round((totalRatio / report.length)) : 0;
            }
            data.push({
                ...value,
                creator: {
                    ...value?.creator,
                    profile_url: getOptimizedImage(value?.creator?.profile_url),
                },
                thumbnail,
                video_url,
                module_count: value?.moduleCount,
                course_progress: completionRatio,
                earned_xp,
                is_subscribed: !!value?.subscribers?.length,
                is_disabled: is_starter,
            });
        }
        console.info("courseData 123", JSON.stringify(data), JSON.stringify(courseData));
        //Now apply parent-child enable/disable logic
        if (is_starter) {
            const dataMap = new Map(data.map(item => [String(item.id), item]));
            for (const item of data) {
                if (!item.parent_id) {
                    item.is_disabled = false;
                } else {
                    const parent = dataMap.get(String(item.parent_id));
                    item.is_disabled = !(parent && parent.course_progress === 100);
                }
            }
        }

        return {
            message: "Games fetched successfully",
            success: true,
            data: data,

        };
    } catch (error) {
        console.error("courseData Error", error);
        const customLogData = {
            service_type: "getCourseStarter",
            type: "courses_starter_fetch_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Games fetched failed",
            success: false,
            data: [],
        };
    }
};

export const getCourseSubscribers = async ({ page = 1, pageSize = 10, search = "", course_id }: GetCourseSubscribers, username: string) => {
    try {
        const searchLower = search?.toLowerCase() || "";
        const courseSubscriber = await CourseSubscribers.findAndCountAll({
            include: [
                {
                    model: Users,
                    as: 'user',
                    required: true,
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username', 'display_name', 'profile_url', 'phone'],
                },
            ],
            where: {
                course_id: course_id,
                status: SUBSCRIBE_COURSE_STATUS.ACTIVE,
                ...(search ? {
                    [Op.or]: [
                        where(fn("LOWER", col("user.first_name")), {
                            [Op.like]: `%${searchLower}%`
                        }),
                        where(fn("LOWER", col("user.last_name")), {
                            [Op.like]: `%${searchLower}%`
                        }),
                        where(fn("LOWER", col("user.display_name")), {
                            [Op.like]: `%${searchLower}%`
                        }),
                    ]
                } : {}),
            },
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [["createdAt", "DESC"]],
        });
        console.info("courseSubscriber", JSON.stringify(courseSubscriber));
        const data = [];
        for (let i = 0; i < courseSubscriber?.rows?.length; i++) {
            const value = courseSubscriber.rows[i].get({ plain: true });
            const report = await getSectionReport(value?.course_id || "", value?.user_id || "");
            let totalRatio = 0;
            let completionRatio = 0;
            if (report) {
                for (const reportData of report) {
                    totalRatio += reportData.completionRatio;
                }
                completionRatio = totalRatio > 0 ? Math.round((totalRatio / report.length)) : 0;
            }
            data.push({
                ...value?.user,
                user_id: value?.user?.id,
                profile_url: getOptimizedImage(value?.user?.profile_url),
                completion_ratio: completionRatio || 0,
                ...value,
            });
        }
        return {
            message: "Game subscribers fetched successfully",
            success: true,
            page,
            pageSize,
            total: courseSubscriber?.count,
            data: data,
        };
    } catch (error) {
        console.error("getCourseSubscribers Error", error);
        const customLogData = {
            service_type: "getCourseSubscribers",
            type: "get_course_subscribers_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Failed to fetch game subscribers",
            success: false,
            page,
            pageSize,
            total: 0,
            data: [],
        };
    }
}

export async function fetchAvailableCourses({ page = 1, pageSize = 10, search = "", category = [], id = "", xp_start, xp_end, is_starter = false, is_completed }: GetCourseRequest, username: string) {
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const user = userData?.toJSON()
        const gamificationHistory = await UserGamificationHistory.findAll({
            where: { user_id: user?.id },
            attributes: ['type', 'type_id'],
            raw: true,
        });

        const achievedLevels = gamificationHistory.filter(g => g.type === SYSTEM_SETTINGS_TYPES.LEVELS).map(g => g.type_id);
        const achievedBadges = gamificationHistory.filter(g => g.type === SYSTEM_SETTINGS_TYPES.BADGES).map(g => g.type_id);
        const achievedTitles = gamificationHistory.filter(g => g.type === SYSTEM_SETTINGS_TYPES.TITLES).map(g => g.type_id);
        const sectionProgressTable = SectionProgress.getTableName();
        const sectionsTable = ModuleSections.getTableName();
        const modulesTable = CourseModules.getTableName();
        console.info('fetchAvailableCourses achievedLevels', achievedLevels, achievedBadges, achievedTitles);
        const whereCondition: any = {
            is_active: COURSE_STATUS.active,
        };

        const searchLower = search?.toLowerCase();
        if (xp_start && xp_end) {
            whereCondition.xp_required = { [Op.between]: [xp_start, xp_end] };
        }
        if (id) {
            whereCondition.id = id;
        }
        if (is_starter) {
            whereCondition.level = STARTER_LEVEL.member;
        }
        // else if (typeof is_completed === 'undefined' && !searchLower) {
        //     whereCondition.level = null;
        // }
        if (searchLower) {
            whereCondition[Op.and] = [
                {
                    [Op.or]: [
                        where(fn('LOWER', col('Courses.title')), { [Op.like]: `%${searchLower}%` }),
                        where(fn('LOWER', col('Courses.description')), { [Op.like]: `%${searchLower}%` }),
                    ],
                },
            ];
        }

        // if (typeof is_completed !== 'undefined') {
        if (!is_starter && typeof is_completed !== 'undefined') {
            // section progress count is less then section count that i don't want
            const completionCondition = !!is_completed ? literal(`
            NOT EXISTS (
              SELECT 1
              FROM ${modulesTable} cm
              WHERE cm.course_id = "Courses"."id"
              AND cm.status = '${STATUS.active.value}'
              AND (
                SELECT COUNT(DISTINCT sp.id)
                FROM ${sectionsTable} ms
                LEFT JOIN ${sectionProgressTable} sp
                  ON sp.section_id = ms.id AND sp.user_id = '${user?.id}'
                  AND sp.is_completed = TRUE
                WHERE ms.module_id = cm.id
                  AND ms.status = '${STATUS.active.value}'
                  AND ms.internal_process_status = '${STATUS.complete.value}'
              ) < COALESCE(
                    NULLIF(cm.min_required_sections, 0),
                    (
                      SELECT COUNT(*) 
                      FROM ${sectionsTable} ms2 
                      WHERE ms2.module_id = cm.id 
                      AND ms2.status = '${STATUS.active.value}'
                      AND ms2.internal_process_status = '${STATUS.complete.value}'
                    )
                )
            )
          `)
                // section progress count is less then section count that i want 
                : literal(`
        EXISTS (
          SELECT 1
          FROM ${modulesTable} cm
          WHERE cm.course_id = "Courses"."id"
          AND cm.status = 'active'
          AND (
            SELECT COUNT(DISTINCT sp.id)
            FROM ${sectionsTable} ms
            LEFT JOIN ${sectionProgressTable} sp
              ON sp.section_id = ms.id
              AND sp.user_id = '${user?.id}'
              AND sp.is_completed = TRUE
            WHERE ms.module_id = cm.id
              AND ms.status = 'active'
              AND ms.internal_process_status = '${STATUS.complete.value}'
          ) < COALESCE(
                NULLIF(cm.min_required_sections, 0),
                (
                  SELECT COUNT(*) 
                  FROM ${sectionsTable} ms2 
                  WHERE ms2.module_id = cm.id 
                  AND ms2.status = 'active'
                  AND ms2.internal_process_status = '${STATUS.complete.value}'
                )
            )
        )
      `);

            whereCondition[Op.and] = whereCondition[Op.and] || [];
            whereCondition[Op.and].push(completionCondition);
        }
        console.info("fetchAvailableCourses whereCondition", JSON.stringify(whereCondition), { is_completed, is_starter, xp_start, xp_end, category, search });

        const subscribersTable = CourseSubscribers.getTableName();
        const courseData = await Courses.findAll({
            where: whereCondition,
            include: [
                {
                    model: Category,
                    as: 'category',
                    required: !!category?.length,
                    attributes: ['id', 'title', 'description', 'status'],
                    ...(!!category.length
                        ? {
                            where: {
                                [Op.or]: [
                                    where(fn('LOWER', col('category.title')), {
                                        [Op.in]: category,
                                    }),
                                ],
                            },
                        }
                        : {}),
                },
                {
                    model: CourseModules,
                    as: 'course_modules',
                    required: false,
                    attributes: [],
                    include: [
                        {
                            model: ModuleSections,
                            as: 'sections',
                            required: false,
                            attributes: [],
                        },
                    ],
                },
                {
                    model: CourseSubscribers,
                    as: 'subscribers',
                    required: is_completed == undefined ? false : true,
                    where: { user_id: user?.id },
                    attributes: [],
                },
                // {
                //     model: CourseProgress,
                //     as: 'course_progress',
                //     required: false,
                //     attributes: ["id", "progress"],
                //     on: literal(`
                //             "course_progress"."course_id" = "Courses"."id"
                //             AND "course_progress"."user_id" = '${user?.id}'
                //             AND "course_progress"."deletedAt" IS NULL
                //         `),
                // },
                {
                    model: Users,
                    required: false,
                    as: 'creator',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username', 'display_name', 'profile_url', 'about'],
                },
                {
                    model: SystemSettingsLevel,
                    as: 'gamification_level',
                    required: false,
                    attributes: ['id', 'name'],
                },
                {
                    model: SystemSettingsBadges,
                    as: 'gamification_badge',
                    required: false,
                    attributes: ['id', 'title', 'image'],
                },
                {
                    model: Titles,
                    as: 'gamification_title',
                    required: false,
                    attributes: ['id', 'name'],
                },
            ],
            attributes: {
                include: [
                    [literal(`COUNT(DISTINCT "course_modules"."id")`), 'module_count'],
                    [literal(`(
                              SELECT COUNT(*) 
                              FROM ${subscribersTable} cs 
                              WHERE cs.course_id = "Courses"."id"
                                AND cs."deletedAt" IS NULL
                            )`),
                        'subscriber_count',
                    ],
                    [literal(`CASE WHEN COUNT("subscribers"."id") > 0 THEN TRUE ELSE FALSE END`), 'is_subscribed'],

                    [
                        literal(`(
                            SELECT 
                                COALESCE(SUM(cm.xp), 0)
                            FROM ${modulesTable} cm
                            WHERE cm.course_id = "Courses"."id"
                              AND cm.status = 'active'
                        )`),
                        'earned_xp',
                    ],
                    [
                        literal(`(
                          SELECT 
                            ROUND(
                              100 * COALESCE(
                                SUM(
                                  LEAST(
                                    (
                                      SELECT COUNT(sp2.id)
                                      FROM ${sectionsTable} ms2
                                      LEFT JOIN ${sectionProgressTable} sp2
                                        ON sp2.section_id = ms2.id
                                        AND sp2.user_id = '${user?.id}'
                                        AND sp2.is_completed = TRUE
                                      WHERE ms2.module_id = cm.id
                                        AND ms2.status = '${STATUS.active.value}'
                                        AND ms2.internal_process_status = '${STATUS.complete.value}'
                                    )::decimal
                                    /
                                    NULLIF(
                                      COALESCE(
                                        NULLIF(cm.min_required_sections, 0),
                                        (
                                          SELECT COUNT(*)
                                          FROM ${sectionsTable} ms3
                                          WHERE ms3.module_id = cm.id
                                            AND ms3.status = '${STATUS.active.value}'
                                            AND ms3.internal_process_status = '${STATUS.complete.value}'
                                        )
                                      ), 0
                                    ),
                                    1
                                  )
                                ) / NULLIF(COUNT(cm.id), 0),
                                0
                              )
                            )
                          FROM ${modulesTable} cm
                          WHERE cm.course_id = "Courses"."id"
                            AND cm.status = '${STATUS.active.value}'
                            AND (
                              COALESCE(
                                NULLIF(cm.min_required_sections, 0),
                                (
                                  SELECT COUNT(*)
                                  FROM ${sectionsTable} ms3
                                  WHERE ms3.module_id = cm.id
                                    AND ms3.status = '${STATUS.active.value}'
                                    AND ms3.internal_process_status = '${STATUS.complete.value}'
                                )
                              ) > 0
                            )
                        )`),
                        'course_progress',
                    ],
                    [
                        literal(`(
                        CASE 
                          WHEN (
                            SELECT cp.progress
                            FROM ${CourseProgress.getTableName()} cp
                            WHERE cp.course_id = "Courses"."id"
                              AND cp.user_id = '${user?.id}'
                              AND cp."deletedAt" IS NULL
                            LIMIT 1
                          ) = 100 
                          THEN TRUE 
                          ELSE FALSE 
                        END
                      )`),
                        'is_completed'
                    ]
                ],
            },
            group: [
                'Courses.id',
                'category.id',
                'creator.id',
                'gamification_level.id',
                'gamification_badge.id',
                'gamification_title.id',
                // 'course_progress.id',
            ],
            order: [
                ...(!is_starter
                    ?
                    [
                        literal(`
                            CASE 
                              WHEN (
                                SELECT cp.progress
                                FROM ${CourseProgress.getTableName()} cp
                                WHERE cp.course_id = "Courses"."id"
                                  AND cp.user_id = '${user?.id}'
                                  AND cp."deletedAt" IS NULL
                                LIMIT 1
                              ) = 100 THEN 1 ELSE 0 END ASC `)] : []),
                //   ...(!is_starter ? [literal(`CASE WHEN (
                //   (
                //     SELECT 
                //       ROUND(
                //         100 *
                //         COALESCE(
                //           SUM(
                //             LEAST(
                //               (
                //                 SELECT COUNT(sp2.id)
                //                 FROM "${sectionsTable}" ms2
                //                 LEFT JOIN "${sectionProgressTable}" sp2
                //                   ON sp2.section_id = ms2.id
                //                   AND sp2.user_id = '${user?.id}'
                //                   AND sp2.is_completed = TRUE
                //                 WHERE ms2.module_id = cm.id
                //                   AND ms2.status = '${STATUS.active.value}'
                //                   AND ms2.internal_process_status = '${STATUS.complete.value}'
                //
                //               )::decimal
                //               /
                //               NULLIF(
                //                 COALESCE(
                //                   NULLIF(cm.min_required_sections, 0),
                //                   (
                //                     SELECT COUNT(*) 
                //                     FROM "${sectionsTable}" ms3
                //                     WHERE ms3.module_id = cm.id 
                //                     AND ms3.status = '${STATUS.active.value}'
                //                     AND ms3.internal_process_status = '${STATUS.complete.value}'
                //                   )
                //                 ), 0
                //               ), 1
                //             )
                //           ) / NULLIF(COUNT(cm.id), 0),
                //           0
                //         )
                //       )
                //     FROM "${modulesTable}" cm
                //     WHERE cm.course_id = "Courses"."id"
                //       AND cm.status = '${STATUS.active.value}'
                //   )
                // ) = 100 THEN 1 ELSE 0 END ASC`)] : []),
                literal(`
                CASE
                  WHEN "Courses"."level" = 'member' THEN 1
                  WHEN EXISTS (
                    SELECT 1 FROM ${subscribersTable} cs
                    WHERE cs.course_id = "Courses"."id"
                      AND cs.user_id = '${user?.id}'
                      AND cs."deletedAt" IS NULL
                  ) THEN 2

                  WHEN (
                    (
                      "Courses"."level_id" IS NULL
                      OR "Courses"."level_id" IN (${achievedLevels.map(id => `'${id}'`).join(', ') || `'00000000-0000-0000-0000-000000000000'`})
                    )
                    AND (
                      "Courses"."badge_id" IS NULL
                      OR "Courses"."badge_id" IN (${achievedBadges.map(id => `'${id}'`).join(', ') || `'00000000-0000-0000-0000-000000000000'`})
                    )
                    AND (
                      "Courses"."title_id" IS NULL
                      OR "Courses"."title_id" IN (${achievedTitles.map(id => `'${id}'`).join(', ') || `'00000000-0000-0000-0000-000000000000'`})
                    )
                  ) THEN 3

                  ELSE 4
                END ASC,
                CASE
                  WHEN "Courses"."level" = 'member' THEN "Courses"."required_order"
                  ELSE NULL
                END ASC,
                "Courses"."createdAt" DESC
              `)
            ],
            subQuery: false,
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });
        console.info("fetchAvailableCourses", JSON.stringify(courseData));

        const missingParentIds: string[] = [];
        const courses = await Promise.all(
            courseData.map(async (course) => {
                if (course.parent_id && !courseData.find(c => c.id === course.parent_id)) {
                    missingParentIds.push(String(course.parent_id));
                }
                const value: any = course.get({ plain: true });
                const video_url = value?.video_url ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${value?.video_url}` : "";
                const thumbnail = value?.thumbnail ? getCourseThumbnailUrl(value?.thumbnail || "") : getThumbnailUrlFromStreamUrl(video_url || "");
                if (value?.gamification_badge?.image) {
                    value.gamification_badge.image = `${process.env.PROFILE_DOMAIN}/${value.gamification_badge.image}`;
                }
                let json_deep_link = JSON.parse(value?.deep_link || '{}');
                let deepLink = json_deep_link?.deep_link;
                if (!json_deep_link?.updated) {
                    const promise = await createBranchIOCourseDeepLink((user?.id as string), value?.id, "course", value?.title, thumbnail);
                    deepLink = promise.link;
                }
                return {
                    ...value,
                    creator: {
                        ...value?.creator,
                        profile_url: getOptimizedImage(value?.creator?.profile_url),
                    },
                    thumbnail,
                    video_url,
                    deep_link: deepLink,
                    is_disabled: false,
                    course_progress: course.is_completed ? 100 : value.course_progress,
                    user_eligibility: {
                        ...(course.gamification_badge ? {
                            badge: {
                                id: course.gamification_badge?.id,
                                image: course.gamification_badge?.image ? `${course.gamification_badge?.image}` : "",
                                is_completed: achievedLevels.includes(course.gamification_level?.id),
                                text: `User needs to achieve '${course?.gamification_badge?.title}' badge`,
                                title: course.gamification_badge?.title,
                            }
                        } : {}),
                        ...(course.gamification_level ? {
                            level: {
                                id: course.gamification_level?.id,
                                is_completed: achievedLevels.includes(course.gamification_level?.id),
                                text: `User needs to complete level '${course?.gamification_level?.name}'`,
                                title: course.gamification_level?.name,
                            }
                        } : {}),
                        ...(course.gamification_title ? {
                            title: {
                                id: course.gamification_title?.id,
                                is_completed: achievedTitles.includes(course.gamification_title?.id),
                                name: course.gamification_title?.name,
                                text: `User needs to complete level '${course?.gamification_level?.name}'`,
                            }
                        } : {})
                    }
                }

            }))
        let data = [];
        // if (is_starter) {
        let missingParents: Courses[] = [];
        if (missingParentIds.length > 0) {
            missingParents = await Courses.findAll({
                where: { id: missingParentIds },
                attributes: [
                    'id',
                    [
                        literal(`(
                      SELECT 
                        ROUND(
                          100 *
                          COALESCE(
                            SUM(
                              LEAST(
                                (
                                  SELECT COUNT(sp2.id)
                                  FROM ${sectionsTable} ms2
                                  LEFT JOIN ${sectionProgressTable} sp2
                                    ON sp2.section_id = ms2.id
                                    AND sp2.user_id = '${user?.id}'
                                    AND sp2.is_completed = TRUE
                                  WHERE ms2.module_id = cm.id
                                    AND ms2.status = 'active'
                                )::decimal /
                                NULLIF(
                                  COALESCE(
                                    NULLIF(cm.min_required_sections, 0),
                                    (
                                      SELECT COUNT(*) 
                                      FROM ${sectionsTable} ms3
                                      WHERE ms3.module_id = cm.id 
                                      AND ms3.status = 'active'
                                    )
                                  ), 0
                                ), 1
                              )
                            ) / NULLIF(COUNT(cm.id), 0),
                            0
                          )
                        )
                      FROM ${modulesTable} cm
                      WHERE cm.course_id = "Courses"."id"
                        AND cm.status = 'active'
                    )`),
                        'course_progress',
                    ],
                ],
                raw: true,
            });
        }
        const parentProgressMap = new Map<string, number>();
        for (const c of [...courses, ...missingParents]) {
            parentProgressMap.set(String(c.id), parseFloat(`${c.course_progress}`));
        }
        for (const course of courses) {
            const parentProgress = parentProgressMap.get(String(course.parent_id)) ?? null;
            let status = 'none';
            const eligible =
                (course.user_eligibility.badge == null || course.user_eligibility.badge.is_completed) &&
                (course.user_eligibility.level == null || course.user_eligibility.level.is_completed) &&
                (course.user_eligibility.title == null || course.user_eligibility.title.is_completed);

            if (eligible) {
                status = "eligible";
            } else {
                status = "locked";
            }

            // 3. Inprogress
            if (course.is_subscribed) {
                status = "inprogress";
            }

            // 4. Completed
            if (parseFloat(course.course_progress || 0) == 100) {
                status = "completed";
            }

            // 5. Disabled
            const isDisabled = !(!course.parent_id || (parentProgress || 0) >= 1);
            if (isDisabled) {
                status = "disabled";
            }
            data.push({
                ...course,
                is_disabled: !(!course.parent_id || (parentProgress || 0) >= 1),
                status: status
            });
        }
        // } else {
        //     data = courses;
        // }
        console.info("fetchAvailableCourses final", JSON.stringify(data));
        return {
            message: "Games fetched successfully",
            success: true,
            data: data,
            page,
            pageSize
        };
    } catch (error) {
        console.error("fetchAvailableCourses error", error);
        const customLogData = {
            service_type: "fetchAvailableCourses",
            type: "courses_available_fetch_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "failed to fetch games",
            success: false,
            data: [],
            page,
            pageSize
        };
    }
}

export async function saveGameShareCount({ gameId, userId }: saveGameShareCountReq, username: string) {
    try {
        if (
            !gameId?.trim() ||
            !userId?.trim()
        ) {
            throw new Error("Missing required fields");
        }
        const reel = await Courses.update(
            {
                share_count: Sequelize.literal(
                    `COALESCE("share_count", 0) + 1`
                ),
            },
            {
                where: { id: gameId },
                returning: true,
            }
        );
        const params: PutCommandInput = {
            TableName: process.env.GAME_SHARE_TABLE,
            Item: {
                pk: `game-${gameId}-${Date.now()}`,
                sk: `user-${userId}-${Date.now()}`,
                game_id: gameId,
                user_id: userId,
                createdAt: new Date().toISOString(),
            },
        };
        await ddbDocClient.send(new PutCommand(params));

        console.info("saveGameShareCount success", reel, gameId);
        return { success: true, message: "Game shared successfully" };
    } catch (e) {
        console.error("saveGameShareCount error", e);
        const customLogData = {
            service_type: "saveGameShareCount",
            type: "save_game_share_count_failed",
            data: [],
            error: e,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Unable to share game" };
    }
}

export const getCourseCompletionMessage = async ({ course_id }: { course_id: string }, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return { success: false, message: "User not found" };
        }
        const coursePro = Courses.findOne({ where: { id: course_id }, attributes: ['completion_message'] });
        const gamificationCondiionsPro = ModuleConditions.findAll({
            where: {
                value: course_id,
            },
            attributes: [],
            include: [
                {
                    model: SystemSettingsLevel,
                    as: 'systemSettingsLevel',
                    required: false,
                    attributes: ['id', 'name'],
                },
                {
                    model: SystemSettingsBadges,
                    as: 'systemSettingsBadges',
                    required: false,
                    attributes: ['id', 'title', 'image'],
                },
                {
                    model: SystemSettingsSubTitle,
                    as: 'systemSettingsSubTitle',
                    required: false,
                    attributes: ['id', 'title', 'description'],
                },
                {
                    model: SystemSettingsXp,
                    as: 'systemSettingsXp',
                    required: false,
                    attributes: ['id', 'name', 'xp_points'],
                },
                {
                    model: Titles,
                    as: 'systemSettingsTitle',
                    required: false,
                    attributes: ['id', 'name'],
                }
            ],
        });
        const [course, gamificationCondiions] = await Promise.all([coursePro, gamificationCondiionsPro]);
        console.info("getCourseCompletionMessage", JSON.stringify(course), JSON.stringify(gamificationCondiions));
        const courseAttach = [];
        for (let i = 0; i < gamificationCondiions?.length; i++) {
            const condition = gamificationCondiions[i];
            if (condition?.systemSettingsLevel) {
                courseAttach.push(
                    `'${condition?.systemSettingsLevel?.name}' progress has been updated for this game.`
                );
            }

            if (condition?.systemSettingsBadges) {
                courseAttach.push(
                    `'${condition?.systemSettingsBadges?.title}' badge progress has been updated for this game.`
                );
            }

            if (condition?.systemSettingsXp) {
                courseAttach.push(
                    `'${condition?.systemSettingsXp?.xp_points}' XP progress has been updated for this game.`
                );
            }

            if (condition?.systemSettingsSubTitle) {
                courseAttach.push(
                    `'${condition?.systemSettingsSubTitle?.title}' subtitle progress has been updated for this game.`
                );
            }

            if (condition?.systemSettingsTitle) {
                courseAttach.push(
                    `'${condition?.systemSettingsTitle?.name}' title progress has been updated for this game.`
                );
            }
        }
        console.info("getCourseCompletionMessage final", {
            message: course?.completion_message,
            courseAttach: courseAttach
        });
        return {
            success: true,
            message: "Course completion message fetched successfully",
            data: {
                message: course?.completion_message,
                courseAttach: courseAttach
            }
        };
    } catch (error) {
        console.error("getCourseCompletionMessage error", error);
        const customLogData = {
            service_type: "getCourseCompletionMessage",
            type: "get_course_completion_message_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to fetch course completion message"
        };
    }
}

export const makeEntryForCourseCompleted = async (user_id: string, username: string) => {
    try {
        const users = await Users.findAll({
            attributes: [
                "id",
                "first_name",
                "last_name",
                "email",
                "username",
                "display_name",
                "profile_url",
                "fcm_token",
                "about",
            ],
            where: {
                ...(!!user_id ? { id: user_id } : {}),
            },
            nest: true,
        });
        const allUsers = users.map(user => user.toJSON());
        const course = await Courses.findAll({
            raw: true,
            nest: true,
        });
        console.info("allUsers", JSON.stringify(allUsers), JSON.stringify(course));
        for (let i = 0; i < allUsers.length; i++) {
            for (let j = 0; j < course.length; j++) {
                const course_id = course[j].id;
                const user_id = allUsers[i].id;
                const result = await Courses.findOne({
                    where: { id: course_id },
                    attributes: [
                        [
                            literal(`(
                          SELECT 
                            ROUND(
                              100 * COALESCE(
                                SUM(
                                  LEAST(
                                    (
                                      SELECT COUNT(sp2.id)
                                      FROM ${ModuleSections.getTableName()} ms2
                                      LEFT JOIN ${SectionProgress.getTableName()} sp2
                                        ON sp2.section_id = ms2.id
                                        AND sp2.user_id = '${user_id}'
                                        AND sp2.is_completed = TRUE
                                      WHERE ms2.module_id = cm.id
                                        AND ms2.status = 'active'
                                        AND ms2.internal_process_status = 'complete'
                                    )::decimal
                                    /
                                    NULLIF(
                                      COALESCE(
                                        NULLIF(cm.min_required_sections, 0),
                                        (
                                          SELECT COUNT(*)
                                          FROM ${ModuleSections.getTableName()} ms3
                                          WHERE ms3.module_id = cm.id
                                            AND ms3.status = 'active'
                                            AND ms3.internal_process_status = 'complete'
                                        )
                                      ), 0
                                    ),
                                    1
                                  )
                                ) / NULLIF(COUNT(cm.id), 0),
                                0
                              )
                            )
                          FROM ${CourseModules.getTableName()} cm
                          WHERE cm.course_id = "Courses"."id"
                            AND cm.status ='active'
                            AND (
                              COALESCE(
                                NULLIF(cm.min_required_sections, 0),
                                (
                                  SELECT COUNT(*)
                                  FROM ${ModuleSections.getTableName()} ms3
                                  WHERE ms3.module_id = cm.id
                                    AND ms3.status = 'active'
                                    AND ms3.internal_process_status ='complete'
                                )
                              ) > 0
                          )
                        )`),
                            'course_progress',
                        ],
                    ],
                    raw: true,
                    nest: true,
                });
                if (result?.course_progress == 100) {
                    const courseprogress = await CourseProgress.findOne({
                        where: {
                            course_id: course_id,
                            user_id: user_id,
                        },
                    });
                    if (!courseprogress) {
                        await CourseProgress.create({
                            course_id: course_id,
                            user_id: user_id,
                            progress: 100,
                        });
                    }
                }
            }
        }
    } catch (error) {
        console.error("makeEntryForCourseCompleted error", error);
        const customLogData = {
            service_type: "makeEntryForCourseCompleted",
            type: "make_entry_for_course_completed_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
    }
}

export const makeStarterTitleEntry = async (user_id: string, courseIds: string[], starter_title_id: string, username: string) => {
    try {
        const users = await Users.findAll({
            attributes: [
                "id",
                "first_name",
                "last_name",
                "email",
                "username",
                "display_name",
                "profile_url",
                "fcm_token",
                "about",
            ],
            where: {
                ...(!!user_id ? { id: user_id } : {}),
            },
            nest: true,
        });
        const allUsers = users.map(user => user.toJSON());
        for (let i = 0; i < allUsers.length; i++) {
            const user_id = allUsers[i].id;
            const result = await Courses.findAll({
                where: {
                    id: { [Op.in]: courseIds }
                },
                attributes: [
                    [
                        literal(`(
                          SELECT 
                            ROUND(
                              100 * COALESCE(
                                SUM(
                                  LEAST(
                                    (
                                      SELECT COUNT(sp2.id)
                                      FROM ${ModuleSections.getTableName()} ms2
                                      LEFT JOIN ${SectionProgress.getTableName()} sp2
                                        ON sp2.section_id = ms2.id
                                        AND sp2.user_id = '${user_id}'
                                        AND sp2.is_completed = TRUE
                                      WHERE ms2.module_id = cm.id
                                        AND ms2.status = 'active'
                                        AND ms2.internal_process_status = 'complete'
                                    )::decimal
                                    /
                                    NULLIF(
                                      COALESCE(
                                        NULLIF(cm.min_required_sections, 0),
                                        (
                                          SELECT COUNT(*)
                                          FROM ${ModuleSections.getTableName()} ms3
                                          WHERE ms3.module_id = cm.id
                                            AND ms3.status = 'active'
                                            AND ms3.internal_process_status = 'complete'
                                        )
                                      ), 0
                                    ),
                                    1
                                  )
                                ) / NULLIF(COUNT(cm.id), 0),
                                0
                              )
                            )
                          FROM ${CourseModules.getTableName()} cm
                          WHERE cm.course_id = "Courses"."id"
                            AND cm.status ='active'
                            AND (
                              COALESCE(
                                NULLIF(cm.min_required_sections, 0),
                                (
                                  SELECT COUNT(*)
                                  FROM ${ModuleSections.getTableName()} ms3
                                  WHERE ms3.module_id = cm.id
                                    AND ms3.status = 'active'
                                    AND ms3.internal_process_status ='complete'
                                )
                              ) > 0
                          )
                        )`),
                        'course_progress',
                    ],
                ],
                raw: true,
                nest: true,
            });
            const totalProgress = result?.reduce((sum, course) => sum + parseFloat(`${course.course_progress}`), 0);
            console.info("result", result, totalProgress);
            if (totalProgress >= 300) {
                const is_available = await UserGamificationHistory.findOne({
                    where: {
                        user_id: user_id,
                        type_id: starter_title_id,
                        type: SYSTEM_SETTINGS_TYPES.TITLES,
                    },
                });
                if (!is_available) {
                    await UserGamificationHistory.create({
                        user_id: user_id,
                        type_id: starter_title_id,
                        type: SYSTEM_SETTINGS_TYPES.TITLES,
                    });
                }
            }
        }

    } catch (error) {
        console.error("makeStarterTitleEntry error", error);
        const customLogData = {
            service_type: "makeStarterTitleEntry",
            type: "make_starter_title_entry_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
    }
}


