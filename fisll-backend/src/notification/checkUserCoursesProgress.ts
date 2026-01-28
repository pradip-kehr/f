import { Op } from "sequelize";
// import { CourseModules, Courses, CourseSubscribers, ModuleSections, SectionProgress, Users } from "../../models";
import { CourseModules } from "../../db/models/CourseModules";
import { Courses } from "../../db/models/Courses";
import { CourseSubscribers } from "../../db/models/CourseSubscribers";
import { ModuleSections } from "../../db/models/ModuleSections";
import { SectionProgress } from "../../db/models/SectionProgress";
import { Users } from "../../db/models/Users";
import { COURSE_STATUS } from "../models/course";
import { STARTER_LEVEL } from "../starterprograms/starterType";

export const checkAllCoursesProgress = async (username: string, level?: string, isSubscribe?: boolean) => {    
    try {
        console.info("username", username);
        console.info("level", level, isSubscribe);
        
        const userData = await Users.findOne({ where: { username: username }, attributes: ['id'] });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        const checkCourse = await Courses.findAll({
            where: { ...(level ? { level } 
                : {[Op.or]: [
                    {
                        level: {
                            [Op.ne]: STARTER_LEVEL.member,
                        },
                    },
                    {
                        level: null,
                    },
                ]}), 
                is_active: COURSE_STATUS.active },
            attributes: ['id', 'title', 'is_active', 'required_order'],
            include: [
                {
                    model: CourseModules,
                    as: 'course_modules',
                    required: false,
                    where: { status: COURSE_STATUS.active },
                    attributes: ['id', 'title', 'status','min_required_sections'],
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
                {
                    model: CourseSubscribers,
                    as: 'subscribers',
                    where: { user_id: user.id },
                    required: isSubscribe,
                    attributes: []
                }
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
                // course_modules: courseModules,
                totalCourseSections,
                totalCompletedCourseSections,
                totalPendingCourseSections,
                courseCompletionRatio,
                course_status: course_status,
            };
        });

        // --- Final Global Status across all courses ---
        // let finalStatus = "not_started";
        // const totalCourses = courseData.length;
        // const completedCourses = courseData.filter(c => c.course_status === "completed").length;
        // const startedCourses = courseData.filter(c => c.course_status !== "not_started").length;
        // if (completedCourses === totalCourses && totalCourses > 0) {
        //     finalStatus = "all_completed";
        // } else if (startedCourses > 0) {
        //     finalStatus = "in_progress";
        // }
        // // --- Short message for user ---
        // let finalMessage = "";
        // switch (finalStatus) {
        //     case "not_started":
        //         finalMessage = "Welcome to FISLL! Start your first game today and begin your journey of growth. Complete games to unlock more content and earn XP!";
        //         break;
        //     case "in_progress":
        //         finalMessage = "Great work on your FISLL journey! Keep completing modules to unlock more games and earn extra XP.";
        //         break;
        //     case "all_completed":
        //         finalMessage = "Congratulations! You’ve completed all your FISLL games. You’ve earned XP and unlocked your full learning path!";
        //         break;
        // }    
        // // console.log("finalStatus", finalStatus);    
        // // console.log("finalMessage", finalMessage); 
        console.info("courseData", JSON.stringify(courseData));   
        return courseData;
    } catch (error) {
        console.error("checkStarterProgram Error", error);
        return {
            success: false,
            message: "Unable to check starter program",
        };
    }
}
