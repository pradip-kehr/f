//Done
// import { CourseModules, Courses, ModuleSections, SectionProgress, Titles, Users } from "../../models";
import { CourseModules } from "../../db/models/CourseModules";
import { Courses } from "../../db/models/Courses";
import { ModuleSections } from "../../db/models/ModuleSections";
import { SectionProgress } from "../../db/models/SectionProgress";
import { Titles } from "../../db/models/Titles";
import { Users } from "../../db/models/Users";
import { SectionProgressReq } from "./courseProgressType";
import { CourseModuleStatus } from "../models/courseModules";
import { ModuleSectionStatus } from "../models/moduleSection";
// import { UserEarnXP } from "../../models/UserEarnXP";
import { UserEarnXP } from "../../db/models/UserEarnXP";

import { sendMutipleNotification } from "../pushNotification";
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
import { appendToS3JsonFile, GenaralAppendToS3JsonFile } from "../helper";
import { checkStarterProgram } from "../starterprograms/startprogramsAPI";
import { addCustomLog } from "../helper/addCustomeLog";
import { MODULE_METRICS, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
// import { UserGamificationHistory } from "../../models/UserGamificationHistory";
import { UserGamificationHistory } from "../../db/models/UserGamificationHistory";
import { literal, Op } from "sequelize";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { PutCommand, PutCommandInput } from "@aws-sdk/lib-dynamodb";
// import { CourseProgress } from "../../models/CompletedCourses";
import { CourseProgress } from "../../db/models/CompletedCourses";
export const updateSectionProgress = async (sectionProgressReq: SectionProgressReq, username?: string) => {
    try {
        const userData = await Users.findOne({
            where: {
                ...(!!sectionProgressReq?.user_id ? { id: sectionProgressReq?.user_id } : { username: username }),
            },
            include: [
                {
                    model: Titles,
                    as: "current_title_info",
                    required: false,
                },
            ],
        });
        let user = userData?.toJSON()
        console.info("updateSectionProgress user", JSON.stringify(user));
        const userId = user?.id;
        if (!userId) {
            return {
                success: false,
                message: "User not found",
                data: null
            };
        }
        let progressUpdatedData: any = {}
        const checkSectionProgress = await SectionProgress.findOne({
            where: {
                section_id: sectionProgressReq.section_id,
                user_id: userId
            }
        });
        if (checkSectionProgress) {
            const updated = await SectionProgress.update({
                progress: sectionProgressReq.progress,
                is_completed: sectionProgressReq.progress >= 100 ? true : false,
                updatedAt: new Date(),
            }, {
                where: {
                    section_id: sectionProgressReq.section_id,
                    user_id: userId
                },
                returning: true,
            });
            console.info("Game progress updated", updated);
            progressUpdatedData = updated[1][0];
            const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
            if (sectionProgressReq.progress >= 100) {
                const sqs = new SQSClient({ region: process.env.AWS_REGION });
                const params2 = {
                    MessageBody: JSON.stringify({
                        event: "LESSON_WATCHED",
                        version: "1.0",
                        occurredAt: new Date().toISOString(),
                        user_id: user?.id,
                        type: SYSTEM_SETTINGS_TYPES.LEVELS,
                        module: MODULE_METRICS.courses.key,
                        metric: MODULE_METRICS.courses.metrics.lessons_watched.key,
                    }),
                    QueueUrl: gamificationLevelQueueUrl,
                };
                await sqs.send(new SendMessageCommand(params2));
            }
        } else {
            const created = await SectionProgress.create({
                section_id: sectionProgressReq.section_id,
                user_id: userId,
                is_completed: sectionProgressReq.progress >= 100 ? true : false,
                progress: sectionProgressReq.progress,
                createdAt: new Date(),
                updatedAt: new Date(),
            })
            console.info("Game progress created", created);
            progressUpdatedData = created;
            const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
            if (sectionProgressReq.progress >= 100) {
                const sqs = new SQSClient({ region: process.env.AWS_REGION });
                const params2 = {
                    MessageBody: JSON.stringify({
                        event: "LESSON_WATCHED",
                        version: "1.0",
                        occurredAt: new Date().toISOString(),
                        user_id: user?.id,
                        type: SYSTEM_SETTINGS_TYPES.LEVELS,
                        module: MODULE_METRICS.courses.key,
                        metric: MODULE_METRICS.courses.metrics.lessons_watched.key,
                    }),
                    QueueUrl: gamificationLevelQueueUrl,
                };
                await sqs.send(new SendMessageCommand(params2));
            }
        }
        const getSectionModule = await ModuleSections.findOne({
            where: {
                id: sectionProgressReq.section_id
            }
        });
        const result = await CourseModules.findOne({
            where: { id: getSectionModule?.module_id, status: CourseModuleStatus.ACTIVE },
            attributes: [
                'id',
                'course_id',
                'title',
                'xp',
                'min_required_sections',
            ],
            include: [
                {
                    model: ModuleSections,
                    as: 'moduleSections',
                    where: { status: ModuleSectionStatus.ACTIVE },
                    attributes: ['id', 'title'],
                    include: [{
                        model: SectionProgress,
                        as: 'sectionProgresses',
                        where: { user_id: userId },
                        required: false,
                        attributes: ['id', 'is_completed', 'progress']
                    }]
                }
            ]
        });
        if (result?.course_id) {
            // calculate course progress
            await updateCourseProgress(result?.course_id, userId);
        }
        console.info("getSectionModuleData", JSON.stringify(result));
        const totalSections = result?.moduleSections?.length || 0;
        const completedSections = result?.moduleSections?.filter((section: any) =>
            section.sectionProgresses && section.sectionProgresses.length > 0 &&
            section.sectionProgresses[0].is_completed
        ).length || 0;
        const completionRatio = totalSections > 0
            ? Math.round((completedSections / (result?.min_required_sections || totalSections)) * 100)
            : 0;
        const xpValue = typeof result?.xp === 'string' ? parseInt(result.xp, 10) : (result?.xp || 0);
        if (completionRatio >= 100) {
            const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
            const sqs = new SQSClient({ region: process.env.AWS_REGION });
            const params2 = {
                MessageBody: JSON.stringify({
                    event: "COURSE_COMPLETED",
                    version: "1.0",
                    occurredAt: new Date().toISOString(),
                    course_id: result?.course_id,
                    user_id: userId,
                    type: SYSTEM_SETTINGS_TYPES.LEVELS,
                    module: MODULE_METRICS.courses.key,
                    metric: MODULE_METRICS.courses.metrics.completed.key,
                }),
                QueueUrl: gamificationLevelQueueUrl,
            };

            const params3 = {
                MessageBody: JSON.stringify({
                    event: "SPECIFIC_COURSES",
                    version: "1.0",
                    occurredAt: new Date().toISOString(),
                    course_id: result?.course_id,
                    user_id: userId,
                    type: SYSTEM_SETTINGS_TYPES.LEVELS,
                    module: MODULE_METRICS.courses.key,
                    metric: MODULE_METRICS.courses.metrics.specific_courses.key,
                }),
                QueueUrl: gamificationLevelQueueUrl,
            };
            await sqs.send(new SendMessageCommand(params2));
            await sqs.send(new SendMessageCommand(params3));
            const description = `Congratulations! You have earned ${result?.xp} XP for completing the module ${result?.title}`;

            const checkUserEarnXP = await UserEarnXP.findOne({
                where: {
                    user_id: userId,
                    module_id: result?.id
                }
            });
            console.info(checkUserEarnXP, "checkUserEarnXP");
            if (checkUserEarnXP) {
                return {
                    message: "you have aleady earned XP for this module",
                    success: true,
                    data: null
                };
            } else {
                const bucket = process.env.FISLL_ASSETS_BUCKET || '';
                const key = `user-logs/${user?.username}.json`;

                let userEarnXP = {}
                if (xpValue > 0) {
                    userEarnXP = await UserEarnXP.create({
                        user_id: userId,
                        module_id: result?.id,
                        earned_xp: result?.xp,
                        createdAt: new Date(),
                        updatedAt: new Date(),
                    })

                    const updateXP = await Users.update({
                        xp_points: (user?.xp_points || 0) + xpValue,
                        updatedAt: new Date(),
                    }, {
                        where: {
                            id: userId
                        }
                    })
                    console.info("updateXP", updateXP);
                    await sqs.send(new SendMessageCommand({
                        MessageBody: JSON.stringify({
                            event: "TOTAL_XP",
                            version: "1.0",
                            occurredAt: new Date().toISOString(),
                            user_id: user?.id,
                            module: MODULE_METRICS.xp.key,
                            metric: MODULE_METRICS.xp.metrics.total_xp.key,
                        }),
                        QueueUrl: gamificationLevelQueueUrl,
                    }));
                }


                // if (sectionProgressReq?.section_id === 'e6516588-2922-48c7-bf11-94890416d240') {
                //     await sendLevelUpNotification({ firebaseToken: user?.fcm_token, user_id: userId, });
                // }
                // make member to starter
                // if (user?.level === USER_LEVEL.member.value) {
                if (user.current_title_info?.order === 1) {
                    const checkStarterProgramData = await checkStarterProgram(user?.username);
                    console.info("checkStarterProgramData", checkStarterProgramData);
                    if (checkStarterProgramData?.progress_status === "all_completed") {
                        const availableTitles = await UserGamificationHistory.findOne({
                            where: {
                                user_id: userId,
                                type_id: user.current_title_info?.id,
                                type: SYSTEM_SETTINGS_TYPES.TITLES,
                            },
                            attributes: ['id'],
                        });
                        if (!availableTitles) {
                            const createHistory = await UserGamificationHistory.create({
                                user_id: userId,
                                type_id: user.current_title_info?.id,
                                type: SYSTEM_SETTINGS_TYPES.TITLES,
                            });
                            console.info("createHistory", createHistory);
                        }
                        const nextTitle = await Titles.findOne({
                            where: {
                                order: {
                                    [Op.gt]: user.current_title_info?.order,
                                },
                            },
                            order: [["order", "ASC"]],
                        });
                        console.info("nextTitle", nextTitle);
                        const updateUserLevel = await Users.update({
                            current_title: nextTitle?.id || user.current_title_info?.id,
                            updatedAt: new Date(),
                        }, {
                            where: { id: userId }
                        });
                        // const updateUserLevel = await Users.update({
                        //     level: USER_LEVEL.starter.value,
                        //     updatedAt: new Date(),
                        // }, {
                        //     where: {
                        //         id: userId
                        //     }
                        // })
                        console.info("updateUserLevel", updateUserLevel);
                        await sendLevelUpNotification({ firebaseToken: user?.fcm_token, user_id: userId });
                    }
                    // const memberCourses=await Courses.findAll({
                    //     where:{
                    //         level:USER_LEVEL.member.value,
                    //         id:result?.id,
                    //     },
                    //     include:[
                    //         {
                    //             model:CourseModules,
                    //             as:"course_modules",
                    //             required:true,
                    //             attributes:["id"],
                    //         }
                    //     ],
                    //     raw:true,
                    //     nest:true,
                    // });
                    // for (let i = 0; i < memberCourses?.length; i++) {                                
                    // }
                }
                return {
                    message: description,
                    success: true,
                    data: userEarnXP
                };
            }
        }
        console.info("getSectionModuleData completionRatio", completionRatio, totalSections, completedSections, result?.xp);
        return {
            message: "Your section progress is updated successfully",
            success: true,
            data: null
        };
    } catch (error) {
        console.error("updateSectionProgress error", error);
        const customLogData = {
            service_type: "course",
            type: "update_section_progress_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Section progress is not updated. please try again",
            success: false,
            data: null
        }
    }
}

export const getSectionReport = async (courseId: string, user_id: string, username?: string) => {
    try {
        const result = await CourseModules.findAll({
            where: { course_id: courseId, status: CourseModuleStatus.ACTIVE },
            attributes: ['id', 'course_id', 'title', 'min_required_sections'],
            include: [
                {
                    model: ModuleSections,
                    as: 'moduleSections',
                    where: { status: ModuleSectionStatus.ACTIVE },
                    attributes: ['id', 'title'],
                    include: [{
                        model: SectionProgress,
                        as: 'sectionProgresses',
                        where: { user_id },
                        required: false,
                        attributes: ['id', 'is_completed']
                    }]
                },
                {
                    model: UserEarnXP,
                    as: 'module_earn_xp',
                    where: { user_id },
                    required: false,
                    attributes: ['id', 'earned_xp']
                }
            ],
        });
        console.info("resultresultresult Test", JSON.stringify(result));
        if (!result) {
            return null
        }

        const courseData = await Promise.all(result?.map((course: any) => {
            const totalSections = course?.moduleSections?.length || 0;
            const completedSections = course?.moduleSections?.filter((section: any) =>
                section.sectionProgresses && section.sectionProgresses.length > 0 &&
                section.sectionProgresses[0].is_completed
            ).length || 0;

            const completionRatio = totalSections > 0 ? Math.round((completedSections / (course?.min_required_sections || totalSections)) * 100) : 0;

            return {
                completionRatio: completionRatio > 100 ? 100 : completionRatio,
                earned_xp: course?.module_earn_xp?.earned_xp || 0,
            }
        }))
        console.info("gameData section report", JSON.stringify(courseData));
        return courseData
    } catch (error) {
        console.error("Error in getSectionReport:", error);
        const customLogData = {
            service_type: "course",
            type: "get_section_report_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return null
    }
}

export const sendLevelUpNotification = async ({ firebaseToken, user_id }: { firebaseToken: string; user_id: string }) => {
    try {
        console.info("sendLevelUpNotification request", firebaseToken, user_id);
        const title = "Congratulations! ";
        const body = "You have been upgraded from Member to Starter.";
        await sendMutipleNotification({
            firebaseToken: [firebaseToken],
            title,
            body,
            extra: {
                type: 'levelUp',
                user_id: user_id,
            },
        });
        const params: PutCommandInput = {
            TableName: process.env.NOTIFICATIONS_TABLE_NAME || "",
            Item: {
                pk: `USER#${user_id}`,
                sk: Date.now(),
                title: title,
                message: body,
                type: 'levelUp',
                status: 'unread',
                readed_at: null,
                created_at: new Date().toISOString(),
            },
            ReturnConsumedCapacity: 'TOTAL',
            ReturnItemCollectionMetrics: 'SIZE',
        };
        const response = await ddbDocClient.send(new PutCommand(params));
        console.info("sendLevelUpNotification notification levelUp response", response);
    } catch (error) {
        console.error("sendLevelUpNotification error", error);
    }
}

const updateCourseProgress = async (course_id: string, user_id: string) => {
    try {
        const courseProgressPro = isCourseCompleted(course_id, user_id);
        const currentCourseProgressPro = CourseProgress.findOne({
            where: {
                course_id: course_id,
                user_id: user_id,
            },
            attributes: ['id'],
            raw: true,
            nest: true,
        });
        const [course_progress, currentCourseProgress] = await Promise.all([
            courseProgressPro, currentCourseProgressPro
        ]);
        if (currentCourseProgress?.id) {
            const course_complete = await CourseProgress.update({
                id: currentCourseProgress?.id,
                progress: course_progress,
                course_id: course_id,
                user_id: user_id,
            }, {
                where: {
                    id: currentCourseProgress?.id,
                },
            });
            console.info("update course_complete", course_complete, currentCourseProgress);
        } else {
            const course_complete = await CourseProgress.create({
                course_id: course_id,
                user_id: user_id,
                progress: course_progress,
            });
            console.info("create course_complete", course_complete, currentCourseProgress);
        }
    } catch (error) {
        console.error("updateCourseProgress error", error);
    }
}

export const isCourseCompleted = async (course_id: string, user_id: string) => {
    try {
        const result = await Courses.findOne({
            where: { id: course_id },
            attributes: [
                [
                    // literal(`(
                    //   SELECT 
                    //     ROUND(
                    //       100 *
                    //       COALESCE(
                    //         SUM(
                    //           LEAST(
                    //             (
                    //               SELECT COUNT(sp2.id)
                    //               FROM "${ModuleSections.getTableName()}" ms2
                    //               LEFT JOIN "${SectionProgress.getTableName()}" sp2
                    //                 ON sp2.section_id = ms2.id
                    //                 AND sp2.user_id = '${user_id}'
                    //                 AND sp2.is_completed = TRUE
                    //               WHERE ms2.module_id = cm.id
                    //                 AND ms2.status = 'active'
                    //             )::decimal /
                    //             NULLIF(
                    //               COALESCE(
                    //                 NULLIF(cm.min_required_sections, 0),
                    //                 (
                    //                   SELECT COUNT(*) 
                    //                   FROM "${ModuleSections.getTableName()}" ms3
                    //                   WHERE ms3.module_id = cm.id 
                    //                   AND ms3.status = 'active'
                    //                   AND ms3.internal_process_status = '${STATUS.complete.value}'
                    //                 )
                    //               ), 0
                    //             ), 1
                    //           )
                    //         ) / NULLIF(COUNT(cm.id), 0),
                    //         0
                    //       )
                    //     )
                    //   FROM "${CourseModules.getTableName()}" cm
                    //   WHERE cm.course_id = "Courses"."id"
                    //     AND cm.status = 'active'
                    // )`),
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
        console.info("isCourseCompleted", result);
        return result?.course_progress || 0;
    } catch (error) {
        console.error("isCourseCompleted error", error);
        return 0;
    }
}
// - users
// = course-sections
// - starter-program
// - course-progress
