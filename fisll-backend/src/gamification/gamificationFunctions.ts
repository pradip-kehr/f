import { Op, Sequelize } from "sequelize";
// import { CourseModules, Courses, CourseSubscribers, GamiFicationProgress, ModuleConditions, ModuleSections, Reels, SectionProgress, SystemSettingsLevel, Titles, Users } from "../../models";
import { CourseModules } from "../../db/models/CourseModules";
import { Courses } from "../../db/models/Courses";
import { CourseSubscribers } from "../../db/models/CourseSubscribers";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { ModuleConditions } from "../../db/models/ModuleConditions";
import { ModuleSections } from "../../db/models/ModuleSections";
import { Reels } from "../../db/models/Reels";
import { SectionProgress } from "../../db/models/SectionProgress";
import { SystemSettingsLevel } from "../../db/models/SystemSettingsLevel";
import { Titles } from "../../db/models/Titles";
import { Users } from "../../db/models/Users";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { QueryCommand } from "@aws-sdk/lib-dynamodb";
import { getProgressByOperator, MODULE_METRICS, } from "../systemSettings/constants";
import { COURSE_STATUS } from "../models/course";
import { STATUS } from "../comman/constance";
import { Comments } from "../../db/models/Comments";


export const getLevelCondition = async (level: string, type: string, module: string, metric: string) => {
    const getLevelCondition = await ModuleConditions.findOne({
        where: {
            type_id: level,
            type: type,
            module: module,
            metric: metric,
            deletedAt: null
        }
    })
    return getLevelCondition;
}
export const getConditionByMetric = async ({ user_id, module, metric, value }: { user_id: string, module: string, metric: string, value?: string }) => {
    try {
        const conditions = await ModuleConditions.findAll({
            where: {
                ...(value ? { value } : {}),
                module,
                metric,
            },
            include: [
                {
                    model: GamiFicationProgress,
                    as: "userProgress",
                    required: false,
                    where: { user_id },
                    attributes: ["id", "progress"],
                },
            ],
            group: ["ModuleConditions.id", "userProgress.id"],
            having: Sequelize.literal(
                `"userProgress"."progress" < 100 OR "userProgress"."progress" IS NULL`
            ),
        });
        return conditions;
    } catch (e) {
        console.error("Error getConditionByMetric:", e)
        return [];
    }
}
export const getUserData = async (user_id: string) => {
    try {
        console.info("getUserData", user_id);
        const userData = await Users.findOne({
            where: {
                id: user_id
            },
            include: [
                {
                    model: Titles,
                    as: "current_title_info",
                    required: false,
                },
            ],
        })
        const user = userData?.toJSON()
        return user;
    } catch (error) {
        console.error("getUserData error", error);
        return null;
    }
}

export const getUserCurrentLevelByid = async (level: string) => {
    const levelData = await SystemSettingsLevel.findOne({
        where: {
            id: level,
            is_active: true,
            deletedAt: null
        }
    })
    return levelData;
}

export const getUserFirstLevel = async () => {
    const levelData = await SystemSettingsLevel.findOne({
        where: {
            is_active: true,
            deletedAt: null
        },
        order: [['createdAt', 'ASC']]
    })
    return levelData;
}

export const findNextLevel = async (level: any) => {
    const levelData = await SystemSettingsLevel.findOne({
        where: {
            createdAt: {
                [Op.gt]: level.createdAt
            },
            deletedAt: null,
            is_active: true
        },
        order: [['createdAt', 'ASC']]
    })
    return levelData;
}

export const compare = (userValue: any, ruleValue: any, operator: string = "=") => {
    switch (operator) {
        case "gt": return userValue > ruleValue;
        case "gte": return userValue >= ruleValue;
        case "lt": return userValue < ruleValue;
        case "lte": return userValue <= ruleValue;
        case "ne": return userValue != ruleValue;
        case "eq": return userValue == ruleValue;
        default:
            console.warn(`Invalid operator "${operator}"`);
            return false;
    }
};

export const getReelLikeCount = async ({ user_id }: { user_id: string }) => {
    try {
        // const levelCondition: any = await getLevelCondition(level_id, SYSTEM_SETTINGS_TYPES.LEVELS, MODULE_METRICS.reels.key, MODULE_METRICS.reels.metrics.liked.key);
        const conditions = await getConditionByMetric({
            user_id,
            module: MODULE_METRICS.reels.key,
            metric: MODULE_METRICS.reels.metrics.liked.key
        });
        console.info("getReelLikeCount conditions", JSON.stringify(conditions));
        let lastEvaluatedKey;
        let totalCount = 0;
        do {
            const result: any = await ddbDocClient.send(
                new QueryCommand({
                    TableName: process.env.REEL_LIKE_TABLE!,
                    IndexName: "user_id-createdAt-index",
                    KeyConditionExpression: "user_id = :user_id",
                    ExpressionAttributeValues: {
                        ":user_id": user_id,
                    },
                    Select: "COUNT",
                    ExclusiveStartKey: lastEvaluatedKey, // pagination
                })
            );

            totalCount += result.Count || 0; // accumulate the count
            lastEvaluatedKey = result.LastEvaluatedKey;
        } while (lastEvaluatedKey);

        console.info("totalCount", totalCount);
        await Promise.all(conditions.map(async (condition) => {
            const checkCount = (totalCount / parseInt(condition?.value || '0')) * 100;
            console.info("checkCount View", checkCount);
            const progressValue = checkCount >= 100 ? 100 : checkCount;

            const checkExist = await GamiFicationProgress.findOne({
                where: {
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                }
            })
            if (!checkExist) {
                await GamiFicationProgress.create({
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                    progress: progressValue,
                })
            } else if (checkExist && progressValue <= 100) {
                await GamiFicationProgress.update({
                    progress: progressValue,
                }, {
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
            }
            return totalCount;
        }));
        return 0;
    } catch (e) {
        console.error("Error getReelLikeCount:", e)
        return 0;
    }
}

export const getReelWatchCount = async ({ user_id }: { user_id: string }) => {
    try {
        // const levelCondition: any = await getLevelCondition(level_id, SYSTEM_SETTINGS_TYPES.LEVELS, MODULE_METRICS.reels.key, MODULE_METRICS.reels.metrics.watched.key);
        const conditions = await getConditionByMetric({
            user_id,
            module: MODULE_METRICS.reels.key,
            metric: MODULE_METRICS.reels.metrics.watched.key
        });
        console.info("getReelWatchCount conditions", JSON.stringify(conditions));
        let lastEvaluatedKey;
        let totalCount = 0;
        do {
            console.info("REEL_VIEWS_TABLE", process.env.REEL_VIEWS_TABLE);
            console.info("user_id", user_id);
            const result: any = await ddbDocClient.send(
                new QueryCommand({
                    TableName: process.env.REEL_VIEWS_TABLE!,
                    KeyConditionExpression: "pk = :pk",
                    ExpressionAttributeValues: {
                        ":pk": `USER#${user_id}`,
                    },
                    Select: "COUNT", // ✅ only return the count, not the items
                    // ExclusiveStartKey: lastEvaluatedKey, // pagination
                })
            );

            totalCount += result.Count || 0; // accumulate the count
            lastEvaluatedKey = result.LastEvaluatedKey;
            console.info("totalCount View result", result);
        } while (lastEvaluatedKey);

        console.info("totalCount View", totalCount);
        await Promise.all(conditions.map(async (condition) => {
            const checkCount = (totalCount / parseInt(condition?.value || '0')) * 100;
            console.info("checkCount View", checkCount);
            const progressValue = checkCount >= 100 ? 100 : checkCount;
            const checkExist = await GamiFicationProgress.findOne({
                where: {
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                }
            })
            if (!checkExist) {
                await GamiFicationProgress.create({
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                    progress: progressValue,
                })
            } else if (checkExist.progress !== progressValue && checkExist.progress < 100) {
                await GamiFicationProgress.update({
                    progress: progressValue,
                }, {
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
            }
        }));
        return 0;
    } catch (e) {
        console.error("Error getReelWatchCount:", e)
        return 0;
    }
}

export const isCompletedSpecificCourse = async (user_id: string, course_id: string): Promise<boolean> => {
    try {
        // const levelCondition: any = await getLevelCondition(level_id, SYSTEM_SETTINGS_TYPES.LEVELS, MODULE_METRICS.courses.key, MODULE_METRICS.courses.metrics.specific_courses.key);
        let [courseConditionInfo, isCompletedCount] = await Promise.all([
            getConditionByMetric({
                user_id,
                module: MODULE_METRICS.courses.key,
                metric: MODULE_METRICS.courses.metrics.specific_courses.key,
                value: course_id,
            }),
            // ModuleConditions.findAll({
            //     where: {
            //         value: course_id,
            //         module: MODULE_METRICS.courses.key,
            //         metric: MODULE_METRICS.courses.metrics.specific_courses.key,
            //     }
            // }),
            getCompletedCourseCount(user_id, course_id)
        ]);
        const isCompleted = isCompletedCount > 0 ? true : false;

        if (isCompleted && courseConditionInfo?.length) {
            await Promise.all([
                courseConditionInfo.map(async (courseCondition) => {
                    const checkExist = await GamiFicationProgress.findOne({
                        where: {
                            user_id: user_id,
                            condition_id: courseCondition.id,
                            type_id: courseCondition.type_id,
                        }
                    })
                    if (!checkExist) {
                        await GamiFicationProgress.create({
                            user_id: user_id,
                            condition_id: courseCondition.id,
                            type_id: courseCondition.type_id,
                            progress: 100,
                        })
                    }
                })
            ]);
        }
        return isCompleted;
    } catch (e) {
        console.error("Error getIsSpecificCourse:", e)
        return false;
    }
}

export const getCompletedCourseCount = async (user_id: string, isSpecificId: string | null): Promise<number> => {
    try {
        const checkCourse = await Courses.findAll({
            where: { is_active: COURSE_STATUS.active },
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
                                where: { user_id: user_id },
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
        const completedCourses = courseData?.filter(c => c.course_status === "completed").length;
        if (isSpecificId) {
            const isSpecificCourse = courseData?.filter(c => c.id === isSpecificId && c.course_status === "completed").length;
            return isSpecificCourse;
        }
        return completedCourses;
    } catch (e) {
        console.error("Error getCompletedCourseCount:", e)
        return 0;
    }
}


export const getTotalCourseCount = async (user_id: string) => {
    try {
        // const levelCondition: any = await getLevelCondition(level_id, SYSTEM_SETTINGS_TYPES.LEVELS, MODULE_METRICS.courses.key, MODULE_METRICS.courses.metrics.completed.key);
        const conditions = await getConditionByMetric({
            user_id,
            module: MODULE_METRICS.courses.key,
            metric: MODULE_METRICS.courses.metrics.completed.key,
        });
        if (!conditions?.length) {
            return 0;
        }
        const completedCourseCount = await getCompletedCourseCount(user_id, null);
        // const checkCount = (completedCourseCount / Number(levelCondition.value)) * 100;
        await Promise.all(conditions.map(async (condition) => {
            const progressValue = getProgressByOperator({
                operator: condition.operator,
                earnedCount: completedCourseCount,
                target: Number(condition.value)
            });
            const checkExist = await GamiFicationProgress.findOne({
                where: {
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                }
            })
            if (!checkExist) {
                await GamiFicationProgress.create({
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                    progress: progressValue,
                })
            } else {
                await GamiFicationProgress.update({
                    progress: progressValue,
                }, {
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
            }
        }));
        return 0;
    } catch (e) {
        console.error("Error getTotalCourseCount:", e)
        return 1;
    }
}

export const getSubscribedCourseCount = async (user_id: string) => {
    try {
        // const levelCondition: any = await getLevelCondition(level_id, SYSTEM_SETTINGS_TYPES.LEVELS, MODULE_METRICS.courses.key, MODULE_METRICS.courses.metrics.subscribed.key);
        const conditions = await getConditionByMetric({
            user_id,
            module: MODULE_METRICS.courses.key,
            metric: MODULE_METRICS.courses.metrics.subscribed.key,
        });
        console.info("getSubscribedCourseCount conditions", JSON.stringify(conditions));
        if (!conditions?.length) {
            return 0;
        }
        const subscribedCoursesCount = await CourseSubscribers.count({
            where: {
                user_id: user_id,
                status: 'active',
            }
        });
        console.info("getSubscribedCourseCount subscribedCoursesCount", subscribedCoursesCount);
        await Promise.all(conditions.map(async (condition) => {
            const progressValue = getProgressByOperator({
                operator: condition.operator,
                earnedCount: subscribedCoursesCount,
                target: Number(condition.value)
            });
            const checkExist = await GamiFicationProgress.findOne({
                where: {
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                }
            })
            if (!checkExist) {
                await GamiFicationProgress.create({
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                    progress: progressValue,
                })
            } else if (checkExist) {
                await GamiFicationProgress.update({
                    progress: progressValue,
                }, {
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
            }
        }));
        return 0;
    } catch (e) {
        console.error("Error getSubscribedCourseCount:", e)
        return 1;
    }
}

export const getLessonsWatchedCount = async (user_id: string) => {
    try {
        // const levelCondition: any = await getLevelCondition(level_id, SYSTEM_SETTINGS_TYPES.LEVELS, MODULE_METRICS.courses.key, MODULE_METRICS.courses.metrics.lessons_watched.key);
        const conditions = await getConditionByMetric({
            user_id,
            module: MODULE_METRICS.courses.key,
            metric: MODULE_METRICS.courses.metrics.lessons_watched.key,
        });
        const lessonsWatchedCount = await SectionProgress.count({
            where: {
                user_id: user_id,
                is_completed: true,
                progress: 100,
            }
        });
        await Promise.all(conditions.map(async (condition) => {
            const progressValue = getProgressByOperator({
                operator: condition.operator,
                earnedCount: lessonsWatchedCount,
                target: Number(condition.value)
            });
            // const checkCount = (lessonsWatchedCount / Number(levelCondition.value)) * 100;
            const checkExist = await GamiFicationProgress.findOne({
                where: {
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                }
            })
            if (!checkExist) {
                await GamiFicationProgress.create({
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                    progress: progressValue,
                })
            } else if (checkExist) {
                await GamiFicationProgress.update({
                    progress: progressValue,
                }, {
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
            }
        }));
        return 0;
    } catch (e) {
        console.error("Error getLessonsWatchedCount:", e)
        return 1;
    }
}

export const getReelCommentCount = async ({ user_id, }: { user_id: string, }) => {
    try {
        // const levelCondition: any = await getLevelCondition(level_id, SYSTEM_SETTINGS_TYPES.LEVELS, MODULE_METRICS.reels.key, MODULE_METRICS.reels.metrics.comments.key);
        const conditions = await getConditionByMetric({
            user_id,
            module: MODULE_METRICS.reels.key,
            metric: MODULE_METRICS.reels.metrics.comments.key
        });
        console.info("getReelCommentCount conditions", JSON.stringify(conditions));
        if (!conditions?.length) {
            return 0;
        }
        let totalCount = 0;
        // let lastEvaluatedKey;
        // do {
        //     console.info("REEL_COMMENTS_TABLE", process.env.REEL_COMMENT_TABLE);
        //     console.info("user_id", user_id);
        //     const result: any = await ddbDocClient.send(
        //         new QueryCommand({
        //             TableName: process.env.REEL_COMMENT_TABLE!,
        //             IndexName: "user_id-comment_id-index",
        //             KeyConditionExpression: "user_id = :user_id",
        //             ExpressionAttributeValues: {
        //                 ":user_id": user_id,
        //             },
        //             Select: "COUNT",
        //             // ExclusiveStartKey: lastEvaluatedKey,
        //         })
        //     );
        //
        //     totalCount += result.Count || 0;
        //     lastEvaluatedKey = result.LastEvaluatedKey;
        //     console.info("totalCount Comment result", result);
        // } while (lastEvaluatedKey);
        totalCount = await Comments.count({
            where: {
                created_by: user_id,
                status: STATUS.active.value,
            },
        });
        console.info("getReelCommentCount totalCount", totalCount);
        await Promise.all(conditions.map(async (condition) => {
            // const checkCount = (totalCount / parseInt(condition?.value || '0')) * 100;
            // const progressValue = checkCount >= 100 ? 100 : checkCount;
            const progressValue = getProgressByOperator({
                operator: condition.operator,
                earnedCount: totalCount,
                target: Number(condition.value)
            });
            const checkExist = await GamiFicationProgress.findOne({
                where: {
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                }
            })
            if (!checkExist) {
                await GamiFicationProgress.create({
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                    progress: progressValue,
                })
            } else if (checkExist.progress !== progressValue && checkExist.progress < 100) {
                await GamiFicationProgress.update({
                    progress: progressValue,
                }, {
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
            }
        }));
        return 0;
    } catch (e) {
        console.error("Error getReelCommentCount:", e)
        return 1;
    }
}

export const getTotalUploadsReelsCount = async ({ user_id }: { user_id: string }): Promise<number> => {
    try {
        // const levelCondition: any = await getLevelCondition(level_id, SYSTEM_SETTINGS_TYPES.LEVELS, MODULE_METRICS.reels.key, MODULE_METRICS.reels.metrics.total_uploads.key);
        const conditions = await getConditionByMetric({
            user_id,
            module: MODULE_METRICS.reels.key,
            metric: MODULE_METRICS.reels.metrics.total_uploads.key,
        });
        if (!conditions?.length) {
            return 0;
        }
        console.info("getTotalUploadsReelsCount conditions", JSON.stringify(conditions));
        const getTotalUploadsReelsCount = await Reels.count({
            where: {
                created_by: user_id,
                status: 'active',
            }
        });
        console.info("getTotalUploadsReelsCount count", getTotalUploadsReelsCount);
        await Promise.all(conditions.map(async (condition) => {
            const progressValue = getProgressByOperator({
                operator: condition.operator,
                earnedCount: getTotalUploadsReelsCount,
                target: Number(condition.value)
            });
            const checkExist = await GamiFicationProgress.findOne({
                where: {
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                }
            })
            if (!checkExist) {
                await GamiFicationProgress.create({
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                    progress: progressValue,
                })
            } else if (checkExist) {
                await GamiFicationProgress.update({
                    progress: progressValue,
                }, {
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
            }
        }));
        return 0;
    } catch (e) {
        console.error("Error getTotalUploadsReelsCount:", e)
        return 1;
    }
}
export const getCountShareReels = async ({ user_id, }: { user_id: string }): Promise<number> => {
    try {
        // const levelCondition: any = await getLevelCondition(level_id, SYSTEM_SETTINGS_TYPES.LEVELS, MODULE_METRICS.reels.key, MODULE_METRICS.reels.metrics.shared.key);
        const conditions = await getConditionByMetric({
            user_id,
            module: MODULE_METRICS.reels.key,
            metric: MODULE_METRICS.reels.metrics.shared.key,
        });
        console.info("getCountShareReels conditions", JSON.stringify(conditions));
        if (!conditions?.length) {
            return 0;
        }
        let lastEvaluatedKey;
        let totalCount = 0;
        do {
            const result: any = await ddbDocClient.send(
                new QueryCommand({
                    TableName: process.env.REEL_SHARE_TABLE!,
                    IndexName: "user_id-createdAt-index",
                    KeyConditionExpression: "user_id = :user_id",
                    ExpressionAttributeValues: {
                        ":user_id": user_id,
                    },
                    Select: "COUNT",
                    ExclusiveStartKey: lastEvaluatedKey,
                })
            );

            totalCount += result.Count || 0; // accumulate the count
            lastEvaluatedKey = result.LastEvaluatedKey;
        } while (lastEvaluatedKey);
        console.info("getCountShareReels count", totalCount);

        await Promise.all(conditions.map(async (condition) => {
            const progressValue = getProgressByOperator({
                operator: condition.operator,
                earnedCount: totalCount,
                target: Number(condition.value)
            });
            const checkExist = await GamiFicationProgress.findOne({
                where: {
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                }
            })
            if (!checkExist) {
                await GamiFicationProgress.create({
                    user_id: user_id,
                    condition_id: condition.id,
                    type_id: condition.type_id,
                    progress: progressValue,
                })
            } else if (checkExist) {
                await GamiFicationProgress.update({
                    progress: progressValue,
                }, {
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
            }
        }));
        return 0;
    } catch (e) {
        console.error("Error getTotalUploadsReelsCount:", e)
        return 1;
    }
}
