// import { Courses, CourseSubscribers, HashTags, Reels, ReelsHashtags, ReelsWatch, Users } from "../../models";
import { Courses } from "../../db/models/Courses";
import { CourseSubscribers } from "../../db/models/CourseSubscribers";
import { HashTags } from "../../db/models/HashTags";
import { Reels } from "../../db/models/Reels";
import { ReelsHashtags } from "../../db/models/ReelsHashtags";
import { ReelsWatch } from "../../db/models/ReelsWatch";
import { Users } from "../../db/models/Users";
import { DASHBOARD_INTERVAL, STATUS } from "../comman/constance";
import { STARTER_LEVEL } from "../starterprograms/starterType";
import { col, fn, Op } from "sequelize";
import { addCustomLog } from "../helper/addCustomeLog";

export async function getUsersCounts(interval: string, username: string) {
    let oneDayAgo = new Date();
    let oneWeekAgo = new Date();

    if (interval === DASHBOARD_INTERVAL.day.value) {
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 1);
    } else if (interval === DASHBOARD_INTERVAL.week.value) {
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    } else if (interval === DASHBOARD_INTERVAL.month.value) {
        oneWeekAgo.setMonth(oneWeekAgo.getMonth() - 1);
    }
    // oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    console.info("oneDayAgooneDayAgooneDayAgo", oneDayAgo);
    const oneDayAgoDate = new Date(oneDayAgo).toISOString().split("T")[0];
    console.info("oneDayAgoDateoneDayAgoDateoneDayAgoDate", oneDayAgoDate);
    try {
        const [
            active_users_count,
            new_signup_users_count,
            daily_active_users_count,
            starter_user_count,
            member_user_count
        ] = await Promise.all([
            Users.count({ where: { status: "active" } }),
            Users.count({
                where: {
                    status: "active",
                    createdAt: { [Op.gte]: oneWeekAgo }
                }
            }),
            Users.count({
                where: {
                    status: "active",
                    last_active: { [Op.gte]: oneDayAgoDate }
                }
            }),
            Users.count({
                where: { status: "active", level: STARTER_LEVEL.starter }
            }),
            Users.count({
                where: { status: "active", level: STARTER_LEVEL.member }
            }),
        ]);

        return {
            active_users_count,
            new_signup_users_count,
            daily_active_users_count,
            starter_user_count,
            member_user_count,
        };
    } catch (error) {
        console.error("getUsersCounts", error);
        const customLogData = {
            service_type: "Dashboard getUsersCounts",
            error,
            interval,
        }
        await addCustomLog(customLogData);
        return {
            active_users_count: 0,
            new_signup_users_count: 0,
            daily_active_users_count: 0,
            starter_user_count: 0,
            member_user_count: 0,
        };
    }
}
export async function getDailyActiveUsers(interval: string, username: string) {
    let oneDayAgo = new Date();
    let name = ""
    if (interval === DASHBOARD_INTERVAL.day.value) {
        name = "Daily Active Users"
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    } else if (interval === DASHBOARD_INTERVAL.week.value) {
        name = "Weekly Active Users"
        oneDayAgo.setDate(oneDayAgo.getDate() - 7);
    } else if (interval === DASHBOARD_INTERVAL.month.value) {
        name = "Monthly Active Users"
        oneDayAgo.setMonth(oneDayAgo.getMonth() - 1);
    }
    try {
        const daily_active_users_count = await Users.findAll({
            where: {
                status: "active",
                last_active: { [Op.gte]: oneDayAgo }
            },
            attributes: ['id', 'username', 'level', 'last_active'],
            order: [['last_active', 'DESC']],
        });
        console.info("getDailyActiveUsers", JSON.stringify({
            daily_active_users_count,
        }));
        const grouped = daily_active_users_count.reduce((acc: any, item: any) => {
            const date = new Date(item.last_active).toISOString().split("T")[0]; // YYYY-MM-DD
            acc[date] = (acc[date] || 0) + 1;
            return acc;
        }, {});

        const series = {
            name: name,
            data: Object.entries(grouped).map(([date, count]) => {
                return {
                    x: new Date(date).getTime(), // timestamp
                    y: count
                }
            })
        };
        return series;
    } catch (error) {
        console.error("getDailyActiveUsers", error);
        const customLogData = {
            service_type: "Dashboard getDailyActiveUsers",
            error,
            interval,
        }
        await addCustomLog(customLogData);
        return [];
    }
}

export async function getReelsViews(interval: string, username: string) {
    let oneDayAgo = new Date();
    let name = ""
    if (interval === DASHBOARD_INTERVAL.day.value) {
        name = "Daily Reels Views"
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    } else if (interval === DASHBOARD_INTERVAL.week.value) {
        name = "Weekly Reels Views"
        oneDayAgo.setDate(oneDayAgo.getDate() - 7);
    } else if (interval === DASHBOARD_INTERVAL.month.value) {
        name = "Monthly Reels Views"
        oneDayAgo.setMonth(oneDayAgo.getMonth() - 1);
    }
    try {
        const reels_views_count = await ReelsWatch.findAll({
            where: {
                createdAt: { [Op.gte]: oneDayAgo }
            },
            attributes: ['id', 'createdAt'],
            order: [['createdAt', 'DESC']],
        });
        console.info("ReelsViewsPerDay", JSON.stringify({
            reels_views_count,
        }));
        const grouped = reels_views_count.reduce((acc: any, item: any) => {
            const date = new Date(item.createdAt).toISOString().split("T")[0]; // YYYY-MM-DD
            acc[date] = (acc[date] || 0) + 1;
            return acc;
        }, {});

        const series = {
            name: name,
            data: Object.entries(grouped).map(([date, count]) => {
                return {
                    x: new Date(date).getTime(), // timestamp
                    y: count
                }
            })
        };
        return series;
    } catch (error) {
        console.error("ReelsViewsPerDay", error);
        const customLogData = {
            service_type: "Dashboard getReelsViews",
            error,
            interval,
        }
        await addCustomLog(customLogData);
        return [];
    }
}
export async function getNewReels(interval: string, username: string) {
    let oneDayAgo = new Date();
    let name = ""
    if (interval === DASHBOARD_INTERVAL.day.value) {
        name = "Daily New Reels"
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    } else if (interval === DASHBOARD_INTERVAL.week.value) {
        name = "Weekly New Reels"
        oneDayAgo.setDate(oneDayAgo.getDate() - 7);
    } else if (interval === DASHBOARD_INTERVAL.month.value) {
        name = "Monthly New Reels"
        oneDayAgo.setMonth(oneDayAgo.getMonth() - 1);
    }
    try {
        const new_reels_count = await Reels.findAll({
            where: {
                createdAt: { [Op.gte]: oneDayAgo }
            },
            attributes: ['id', 'createdAt'],
            order: [['createdAt', 'DESC']],
        });
        console.info("NewReelsPerDay", JSON.stringify({
            new_reels_count,
        }));
        const grouped = new_reels_count.reduce((acc: any, item: any) => {
            const date = new Date(item.createdAt).toISOString().split("T")[0]; // YYYY-MM-DD
            acc[date] = (acc[date] || 0) + 1;
            return acc;
        }, {});

        const series = {
            name: name,
            data: Object.entries(grouped).map(([date, count]) => {
                return {
                    x: new Date(date).getTime(), // timestamp
                    y: count
                }
            })
        };

        return series;
    } catch (error) {
        console.error("NewReelsPerDay", error);
        const customLogData = {
            service_type: "Dashboard getNewReels",
            error,
            interval,
        }
        await addCustomLog(customLogData);
        return [];
    }
}
export async function getTopCourseSubscribers(interval: string, username: string) {
    try {
        let oneDayAgo = new Date();
        let name = ""
        if (interval === DASHBOARD_INTERVAL.day.value) {
            name = "Daily Top Game Subscribers"
            oneDayAgo.setDate(oneDayAgo.getDate() - 1);
        } else if (interval === DASHBOARD_INTERVAL.week.value) {
            name = "Weekly Top Game Subscribers"
            oneDayAgo.setDate(oneDayAgo.getDate() - 7);
        } else if (interval === DASHBOARD_INTERVAL.month.value) {
            name = "Monthly Top Game Subscribers"
            oneDayAgo.setMonth(oneDayAgo.getMonth() - 1);
        }

        const getStarterCourse = await Courses.findAll({
            where: {
                level: STARTER_LEVEL.member,
                is_active: STATUS.active.value
            },
            attributes: ['id', 'createdAt'],
        });
        console.info("getStarterCourse", JSON.stringify({
            getStarterCourse,
        }));

        const topweekCourseSubcribe = await CourseSubscribers.findAll({
            where: {
                course_id: { [Op.notIn]: getStarterCourse.map((item: any) => item.id) },
                createdAt: { [Op.gte]: oneDayAgo }
            },
            include: [
                {
                    model: Courses,
                    as: 'course',
                    attributes: ["id", "title"], // you get course title here
                },
            ],
            attributes: [
                "course_id",
                [fn("COUNT", col("CourseSubscribers.course_id")), "subscribe_count"],
                [col('course.title'), 'title'],
            ],
            group: ["CourseSubscribers.course_id", "course.id"],
            order: [[fn("COUNT", col("CourseSubscribers.course_id")), "DESC"]],
            nest: true
        });
        return topweekCourseSubcribe.slice(0, 5);

    } catch (error) {
        console.error("TopCourseSubcribePerDay", error);
        const customLogData = {
            service_type: "Dashboard TopCourseSubcribePerDay",
            error,
            interval,
        }
        await addCustomLog(customLogData);
        return []
    }
}
export async function getTopHashtag(interval: string, username: string) {
    try {
        let oneDayAgo = new Date();
        let name = ""
        if (interval === DASHBOARD_INTERVAL.day.value) {
            name = "Daily Top Hashtag"
            oneDayAgo.setDate(oneDayAgo.getDate() - 1);
        } else if (interval === DASHBOARD_INTERVAL.week.value) {
            name = "Weekly Top Hashtag"
            oneDayAgo.setDate(oneDayAgo.getDate() - 7);
        } else if (interval === DASHBOARD_INTERVAL.month.value) {
            name = "Monthly Top Hashtag"
            oneDayAgo.setMonth(oneDayAgo.getMonth() - 1);
        } else if (interval === DASHBOARD_INTERVAL.two_month.value) {
            name = "Two Month Top Hashtag"
            oneDayAgo.setMonth(oneDayAgo.getMonth() - 2);
        }
        const topweekHashtag = await ReelsHashtags.findAll({
            where: {
                createdAt: { [Op.gte]: oneDayAgo }
            },
            include: [
                {
                    model: HashTags,
                    as: 'tag',
                    attributes: ["id", "tag_name"], // you get course title here
                },
            ],
            attributes: [
                "tag_id",
                [fn("COUNT", col("ReelsHashtags.tag_id")), "tag_count"],
                [col('tag.tag_name'), 'tag_name'],
            ],
            group: ["ReelsHashtags.tag_id", "tag.id"],
            order: [[fn("COUNT", col("ReelsHashtags.tag_id")), "DESC"]],
            nest: true,
            limit: 5
        });
        return topweekHashtag
    } catch (error) {
        const customLogData = {
            service_type: "Dashboard getTopHashtag",
            error,
            interval,
        }
        await addCustomLog(customLogData);
        console.error("TopHashtagPerDay", error);
        return false;
    }
}
