import { initDb } from "../../db/models";
import { Courses, } from "../../db/models/Courses";
import { Users } from "../../db/models/Users";
import { getSequelize } from "../../db/sequelize";
import { appendToS3JsonFile, GenaralAppendToS3JsonFile } from "../helper";

export const handler = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    for (const record of event.Records) {
        try {
            const data = record?.body ? JSON.parse(record.body) : {};
            console.info("Courses Background Worker Called", data);
            switch (data?.functionName) {
                case "subscribeCourse":
                    await incrementCourseSubscriberCount(data?.data?.courseId);
                    break;
                case "unsubscribeCourse":
                    await decrementCourseSubscriberCount(data?.data?.courseId);
                    break;
                case "userActivity":
                    await userActivity(data?.data);
                    break;
                default:
                    console.info("Unknown function name", data?.functionName);
            }
        } catch (error) {
            console.error("Error in handler:", error,);
        }
    }
};

const incrementCourseSubscriberCount = async (courseId: string,) => {
    try {
        const updatedcoursesubscriber = await Courses.increment("subscriber_count", {
            by: 1,
            where: { id: courseId },
        });
        console.info(updatedcoursesubscriber, "pkkkk");
    } catch (error) {
        console.error("Error in handler:", error);
    }
};
const decrementCourseSubscriberCount = async (courseId: string,) => {
    try {
        const updatedcoursesubscriber = await Courses.decrement("subscriber_count", {
            by: 1,
            where: { id: courseId },
        });
        console.info(updatedcoursesubscriber, " decrementCourseSubscriberCount pkkk");
    } catch (error) {
        console.error("Error in handler: decrementCourseSubscriberCount", error);
    }
};
const userActivity = async (data: any) => {
    try {
        console.info("userActivity", data);
        const userData = await Users.findOne({ where: { username: data?.username } });
        const user = userData?.toJSON()
        const course = await Courses.findOne({ where: { id: data?.courseId } });
        const bucket = process.env.FISLL_ASSETS_BUCKET || '';
        const key = `user-logs/${data?.username}.json`;
        // const logData = {
        //     type: "start_course",
        //     data: {
        //         course_id: data?.courseId,
        //         user_id: user?.id,
        //         title: course?.title,
        //         xp_required: course?.xp_required,
        //     },
        //     created_at: new Date().toISOString()
        // };
        // await appendToS3JsonFile(bucket, key, 'user_activity', logData);
        // await GenaralAppendToS3JsonFile(bucket, data?.username, logData);

    } catch (error) {
        console.error("Error in handler: userActivity", error);
    }
};
