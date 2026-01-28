import { Op } from "sequelize";
// import { CourseModules, Courses, CourseTasks, ModuleSections, Users } from "../../models";
import { CourseModules } from "../../db/models/CourseModules";
import { Courses } from "../../db/models/Courses";
import { CourseTasks } from "../../db/models/CourseTasks";
import { ModuleSections } from "../../db/models/ModuleSections";
import { Users } from "../../db/models/Users";
import { STARTER_LEVEL, TASK_TYPES } from "./starterType";
import { startOfDay, differenceInCalendarDays } from "date-fns";
import { sendNotification } from "../pushNotification";
import { COURSE_STATUS } from "../models/course";
import { STATUS } from "../comman/constance";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { PutCommand, PutCommandInput } from "@aws-sdk/lib-dynamodb";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";

export const handler: any = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    try {
        const today = startOfDay(new Date());

        const CoursesModuleSections = await Courses.findAll({
            where: {
                is_active: COURSE_STATUS.active,
                level: STARTER_LEVEL.member
            },
            attributes: ['id', 'title', 'description', 'level'],
            include: [
                {
                    model: CourseModules, as: "course_modules",
                    where: {
                        status: "active",
                    },
                    attributes: ['id', 'title', 'description'],
                    required: true,
                    include: [
                        {
                            model: ModuleSections, as: "moduleSections",
                            where: {
                                status: "active",
                                task_type: TASK_TYPES.multi_day.value,
                                task_count: { [Op.ne]: null },
                                task_interval: { [Op.ne]: null }
                            },
                            required: true,
                            attributes: ['id', 'title', 'description', 'task_type', 'task_count', 'task_interval']
                        },
                    ]
                },
            ],
        })

        console.info("CoursesModuleSections", JSON.stringify(CoursesModuleSections));
        const allCourses: any = CoursesModuleSections;
        for (const course of allCourses) {
            for (const module of course.course_modules) {
                for (const section of module.moduleSections) {
                    const tasks = await CourseTasks.findAll({
                        where: {
                            course_id: course.id,
                            module_id: module.id,
                            section_id: section.id,
                        },
                        include: [
                            {
                                model: Users, as: "user", where: { status: "active" },
                                attributes: ['id', 'fcm_token']
                            }
                        ],
                        order: [["createdAt", "DESC"]], // last task on top                        
                    });
                    console.info("tasks", JSON.stringify(tasks));
                    const grouped: any = {};
                    for (const task of tasks) {
                        if (!grouped[task.user_id]) {
                            grouped[task.user_id] = { user: task.user, lastTask: task, total: 0 };
                        }
                        grouped[task.user_id].total++;
                    }
                    for (const key of Object.keys(grouped)) {
                        const { user, lastTask, total } = grouped[key];
                        const lastDate = startOfDay(new Date(lastTask.createdAt));
                        const diff = differenceInCalendarDays(today, lastDate);
                        if (diff > section.task_interval) {
                            const task = tasks.find((task) => task.user_id === user.id);
                            const pending = section.task_count - total;
                            const body = `You missed yesterday's task in "${section.title}". Your progress has been reset. Please start again.`;
                            const title = section.title;
                            if (user.fcm_token && section.task_count > total) {
                                try {
                                    await CourseTasks.update({
                                        status: STATUS.rejected.value,
                                        comment: "Task expired",
                                        updatedAt: new Date(),
                                        deletedAt: new Date(),
                                    }, {
                                        where: { user_id: user.id, section_id: section.id }
                                    });
                                    const notification = await sendNotification({
                                        firebaseToken: user.fcm_token,
                                        title: title,
                                        body: body,
                                        extra: {
                                            type: 'course',
                                            course_id: course.id,
                                        },
                                    });
                                    console.info("notification success", notification);
                                    const params: PutCommandInput = {
                                        TableName: process.env.NOTIFICATIONS_TABLE_NAME,
                                        Item: {
                                            pk: `USER#${user.id}`,
                                            sk: Date.now(),
                                            title: title,
                                            message: body,
                                            course_id: course.id,
                                            module_id: module.id,
                                            section_id: section.id,
                                            type: "course",
                                            status: 'unread',
                                            readed_at: null,
                                            created_at: new Date().toISOString(),
                                        },
                                    };
                                    await ddbDocClient.send(new PutCommand(params));
                                } catch (error) {
                                    console.error("notification error", error);
                                }
                            }
                        }
                    }
                }
            }
        }
        return {
            message: "Missing task alert sent successfully",
            success: true,
            data: [],
        };
    } catch (error) {
        console.error("Missing task alert Error", error);
        return {
            data: [],
            success: false,
            message: "Missing task alert failed",
        };
    }
}
