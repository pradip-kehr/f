import { Op } from "sequelize";
// import { SystemSettingsBadges, Challenges, Courses, SystemSettingsSubTitle, SystemSettingsLevel, Users, ModuleConditions } from "../../models";
import { SystemSettingsBadges } from "../../db/models/SystemSettingsBadges";
import { Challenges } from "../../db/models/Challenges";
import { Courses } from "../../db/models/Courses";
import { SystemSettingsSubTitle } from "../../db/models/SystemSettingsSubTitle";
import { SystemSettingsLevel } from "../../db/models/SystemSettingsLevel";
import { Users } from "../../db/models/Users";
import { ModuleConditions } from "../../db/models/ModuleConditions";
import {
    getCourseThumbnailUrl,
    getThumbnailUrlFromStreamUrl,
    PutSignedUrlFunction,
} from "../helper";
import {
    addSystemSettingsLevelRequest,
    updateSystemSettingsLevelRequest,
} from "../models/systemSettings";
import { MODEL_MAP, SYSTEM_SETTINGS_TYPES, TYPE_MAP } from "./constants";
import { addCustomLog } from "../helper/addCustomeLog";

export async function addSystemSettingsLevel(request: addSystemSettingsLevelRequest, username: string) {
    try {
        let {
            name,
            description,
            logic_type,
            is_active,
            color,
            image,
            conditions,
            type,
            order = 0,
            // prev_display_order,
            // next_display_order,
            title,
            xp_points,
            frequency,
        } = request;
        // Create the system settings level
        const userData = await Users.findOne({
            attributes: ["id"],
            where: { username: username },
        });
        const checkUser = userData?.toJSON()
        // const newOrder = calculateDisplayOrder(
        //   prev_display_order,
        //   next_display_order
        // );
        const model = MODEL_MAP[type];
        const typeString = TYPE_MAP[type];

        if (!model || !typeString) {
            throw new Error("Invalid system settings type");
        }
        if (type === SYSTEM_SETTINGS_TYPES.TITLES) {
            let titleCount = await model.count();
            if ((order) <= 1 && titleCount >= 2) {
                return {
                    success: false,
                    message: "Order must be greater than 1",
                };
            }
            if (titleCount < 2) {
                order = titleCount === 0 ? 0 : (titleCount || 0);
            } else {
                order = typeof order === "number" ? order : titleCount;
            }
        }
        const mainsystemSettingsData = await model.create({
            ...(name ? { name } : {}),
            ...(title ? { title } : {}),
            ...(xp_points ? { xp_points } : {}),
            ...(frequency ? { frequency } : {}),
            description,
            logic_type,
            is_active,
            ...(order ? { order: order } : {}),
            ...(color ? { color } : {}),
            ...(typeString === SYSTEM_SETTINGS_TYPES.BADGES ? { image } : {}),
            created_by: checkUser?.id || username,
            updated_by: checkUser?.id || username,
        });
        // Add conditions if provided
        if (!mainsystemSettingsData?.id) {
            throw new Error("Failed to create system settings level");
        }

        if (conditions && conditions?.length > 0) {
            const conditionsToCreate = await Promise.all(
                conditions?.map((cond: any) => ({
                    type_id: mainsystemSettingsData?.id,
                    type: type,
                    module: cond.module,
                    metric: cond.metric,
                    operator: cond.operator,
                    value: cond.value,
                }))
            );
            await ModuleConditions.bulkCreate(conditionsToCreate);
        }

        return {
            success: true,
            message: "System settings level created successfully",
            data: mainsystemSettingsData,
        };
    } catch (error: any) {
        console.error("Error creating system settings level:", error);
        const customLogData = {
            service_type: "addSystemSettingsLevel",
            type: "add_system_settings_level_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to create system settings level",
            error: error.message,
        };
    }
}

export async function getSystemSettingsLevels(page: number, pageSize: number, search: string, type: string, username: string) {
    try {
        const whereClause = {
            deletedAt: null,
            ...(search
                ? {
                    name: {
                        [Op.iLike]: `%${search}%`,
                    },
                }
                : {}),
        };
        // Ensure page and pageSize are valid numbers
        const validPage = page || 1;
        const validPageSize = pageSize || 10;
        const model = MODEL_MAP[type];
        const typeString = TYPE_MAP[type];

        if (!model || !typeString) {
            throw new Error("Invalid system settings type");
        }

        const systemSettingsAllData = await model.findAndCountAll({
            where: whereClause,
            limit: validPageSize,
            offset: (validPage - 1) * validPageSize,
            order: [
                ...(type === SYSTEM_SETTINGS_TYPES.TITLES ? [["order", "ASC"]] : []),
                ["createdAt", "ASC"],
                [{ model: ModuleConditions, as: "conditions" }, "createdAt", "ASC"],
            ],
            include: [
                {
                    attributes: [
                        "id",
                        "type",
                        "type_id",
                        "module",
                        "metric",
                        "operator",
                        "value",
                        "createdAt",

                    ],
                    model: ModuleConditions,
                    as: "conditions",
                    where: { type: typeString, deletedAt: null },
                    required: false,
                },
            ],
            distinct: true,
        });
        console.info("systemSettingsAllData raw", JSON.stringify(systemSettingsAllData));
        if (!systemSettingsAllData?.rows?.length) {
            return {
                success: true,
                message: "No system settings levels found",
                data: [],
                page: validPage,
                pageSize: validPageSize,
                total: 0,
            };
        }
        if (typeString === SYSTEM_SETTINGS_TYPES.BADGES) {
            systemSettingsAllData.rows = systemSettingsAllData?.rows?.map(
                (level: any) => {
                    if (level?.image) {
                        level.image = process.env.PROFILE_DOMAIN + "/" + level?.image;
                    }
                    return level;
                }
            );
        }
        // Fetch related models in one go
        const [courses, challenges, subtitles, badges, levels] = await Promise.all([
            Courses.findAll({
                attributes: ["id", "title", "thumbnail", "video_url"],
                where: {
                    id: {
                        [Op.in]: systemSettingsAllData?.rows?.flatMap((level: any) =>
                            level?.conditions
                                ?.filter(
                                    (cond: any) =>
                                        cond?.module === "courses" &&
                                        cond?.metric === "specific_courses"
                                )
                                ?.map((cond: any) => cond?.value)
                                ?.filter((cond: any) => cond)
                        ),
                    },
                },
                raw: true,
            }),
            Challenges.findAll({
                attributes: ["id", "title"],
                where: {
                    id: {
                        [Op.in]: systemSettingsAllData?.rows?.flatMap((level: any) =>
                            level?.conditions
                                ?.filter(
                                    (cond: any) =>
                                        cond?.module === "challenge" &&
                                        cond?.metric === "specific_challenges"
                                )
                                ?.map((cond: any) => cond?.value)
                                ?.filter((cond: any) => cond)
                        ),
                    },
                },
                raw: true,
            }),
            SystemSettingsSubTitle.findAll({
                attributes: ["id", "title"],
                where: {
                    id: {
                        [Op.in]: systemSettingsAllData?.rows?.flatMap((level: any) =>
                            level?.conditions
                                ?.filter(
                                    (cond: any) =>
                                        cond?.module === "sub_title" &&
                                        cond?.metric === "specific_subtitle"
                                )
                                ?.map((cond: any) => cond?.value)
                                ?.filter((cond: any) => cond)
                        ),
                    },
                },
                raw: true,
            }),
            SystemSettingsBadges.findAll({
                attributes: ["id", "title", "image"],
                where: {
                    id: {
                        [Op.in]: systemSettingsAllData?.rows?.flatMap((level: any) =>
                            level?.conditions
                                ?.filter(
                                    (cond: any) =>
                                        cond?.module === "badge" &&
                                        cond?.metric === "specific_badge"
                                )
                                ?.map((cond: any) => cond?.value)
                                ?.filter((cond: any) => cond)
                        ),
                    },
                },
                raw: true,
            }),
            SystemSettingsLevel.findAll({
                attributes: ["id", "name"],
                where: {
                    id: {
                        [Op.in]: systemSettingsAllData?.rows?.flatMap((level: any) =>
                            level?.conditions
                                ?.filter(
                                    (cond: any) =>
                                        cond?.module === "level" &&
                                        cond?.metric === "level_completed"
                                )
                                ?.map((cond: any) => cond?.value)
                                ?.filter((cond: any) => cond)
                        ),
                    },
                },
                raw: true,
            }),
        ]);

        const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]));
        const challengeMap = Object.fromEntries(challenges.map((c) => [c.id, c]));
        const subtitleMap = Object.fromEntries(subtitles.map((s) => [s.id, s]));
        const badgeMap = Object.fromEntries(badges.map((b) => [b.id, b]));
        const levelMap = Object.fromEntries(levels.map((l) => [l.id, l]));

        const enrichedData = systemSettingsAllData?.rows?.map((level: any) => ({
            ...level?.toJSON(),
            conditions: level?.conditions?.map((cond: any) => {
                const course =
                    cond?.module === "courses" && cond?.metric === "specific_courses"
                        ? courseMap?.[cond.value] || null
                        : null;
                const challenge =
                    cond?.module === "challenge" && cond?.metric === "specific_challenges"
                        ? challengeMap?.[cond.value] || null
                        : null;
                const badge =
                    cond?.module === "badge" && cond?.metric === "specific_badge"
                        ? badgeMap?.[cond.value] || null
                        : null;
                const sub_title =
                    cond?.module === "sub_title" && cond?.metric === "specific_subtitle"
                        ? subtitleMap?.[cond.value] || null
                        : null;
                const level =
                    cond?.module === "level" && cond?.metric === "level_completed"
                        ? levelMap?.[cond.value] || null
                        : null;

                // Transform course thumbnail
                let transformedThumbnail = "";
                if (course) {
                    const video_url = course?.video_url
                        ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${course.video_url}`
                        : "";
                    transformedThumbnail = course?.thumbnail
                        ? getCourseThumbnailUrl(course?.thumbnail)
                        : getThumbnailUrlFromStreamUrl(video_url);
                }
                if (badge && typeString === SYSTEM_SETTINGS_TYPES.BADGES) {
                    badge.image = process.env.PROFILE_DOMAIN + "/" + badge?.image;
                }

                return {
                    ...cond?.toJSON(),
                    course: course
                        ? { ...course, thumbnail: transformedThumbnail }
                        : null,
                    challenge,
                    badge,
                    sub_title,
                    level,
                };
            }),
        }));

        return {
            success: true,
            message: "System settings levels retrieved successfully",
            data: enrichedData,
            total: systemSettingsAllData.count,
            page,
            pageSize,
        };
    } catch (error: any) {
        console.error("Error getting system settings levels:", error);
        const customLogData = {
            service_type: "getSystemSettingsLevels",
            type: "get_system_settings_levels_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to retrieve system settings levels",
            error: error.message,
        };
    }
}

export async function updateSystemSettingsLevel(request: updateSystemSettingsLevelRequest, username: string) {
    try {
        let {
            id,
            name,
            title,
            description,
            logic_type,
            is_active,
            color,
            conditions,
            type,
            image,
            order,
            // prev_display_order,
            // next_display_order,
            xp_points,
            frequency,
        } = request;

        const model = MODEL_MAP[type as string];
        const typeString = TYPE_MAP[type as string];

        if (!model || !typeString) {
            throw new Error("Invalid system settings type");
        }

        const checkUserPro = Users.findOne({
            attributes: ["id"],
            where: { username: username },
        });
        const modelConditionsPro = ModuleConditions.findAll({
            where: {
                type_id: id,
            },
            raw: true,
        });
        const modelInstancePro = model.findByPk(id);
        const [checkUserData, modelConditions, modelInstance] = await Promise.all([checkUserPro, modelConditionsPro, modelInstancePro]);
        const checkUser = checkUserData?.toJSON()
        if (!modelInstance) {
            throw new Error("System settings level not found");
        }

        // const newOrder = calculateDisplayOrder(
        //   prev_display_order || null,
        //   next_display_order || null
        // );
        // if (typeof order == "number" && order <= 1 && type === SYSTEM_SETTINGS_TYPES.TITLES) {
        //     return {
        //         success: false,
        //         message: "Order must be greater than 1",
        //     };
        // }
        if (type === SYSTEM_SETTINGS_TYPES.TITLES && (order || 0) <= 1) {
            order = await model.count();
        }
        await modelInstance.update({
            ...(name ? { name } : {}),
            ...(title ? { title } : {}),
            ...(xp_points ? { xp_points } : {}),
            ...(frequency ? { frequency } : {}),
            description,
            logic_type,
            is_active,
            ...(order ? { order: order } : {}),
            ...(color ? { color } : {}),
            ...(typeString === SYSTEM_SETTINGS_TYPES.BADGES ? { image } : {}),
            updated_by: checkUser?.id || username,
        });

        if (conditions && conditions.length > 0) {
            // await ModuleConditions.destroy({
            //     where: {
            //         type_id: id,
            //         type: typeString,
            //     },
            // });
            const conditionIds = conditions.filter((c) => !!c.id).map((c) => c.id);
            const idsToDelete = modelConditions.filter((ec) => !conditionIds.includes(ec.id)).map((ec) => ec.id);
            const updateConditions = conditions?.filter((cond) => !!cond.id);
            const createConditions = conditions?.filter((cond) => !cond.id);
            const conditionsToCreate = await Promise.all(
                createConditions?.map((cond) => ({
                    type_id: id,
                    type: typeString,
                    module: cond.module,
                    metric: cond.metric,
                    operator: cond.operator,
                    value: cond.value,
                }))
            );
            if (idsToDelete.length > 0) {
                await ModuleConditions.destroy({
                    where: { id: { [Op.in]: idsToDelete } },
                });
            }
            await Promise.all([
                ModuleConditions.bulkCreate(conditionsToCreate),
                Promise.all(
                    updateConditions?.map((cond) => {
                        return ModuleConditions.update(
                            {
                                module: cond.module,
                                metric: cond.metric,
                                operator: cond.operator,
                                value: cond.value,
                            },
                            { where: { id: cond.id } }
                        );
                    })
                )
            ]);
        }
        return {
            success: true,
            message: "System settings level updated successfully",
            data: modelInstance,
        };
    } catch (error: any) {
        console.error("Error updating system settings level:", error);
        const customLogData = {
            service_type: "updateSystemSettingsLevel",
            type: "update_system_settings_level_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to update system settings level",
            error: error.message,
        };
    }
}

export async function deleteSystemSettingsLevel(id: string, type: string, username: string) {
    try {
        const model = MODEL_MAP[type as string];
        const typeString = TYPE_MAP[type as string];

        if (!model || !typeString) {
            throw new Error("Invalid system settings type");
        }

        // const modelInstance = await model.findByPk(id);
        // if (!modelInstance) {
        //     throw new Error("System settings not found");
        // }

        await ModuleConditions.destroy({
            where: {
                type_id: id,
                type: typeString,
            },
        });

        await model.update({
            deletedAt: new Date(),
        }, { where: { id: id } });

        return {
            success: true,
            message: "System settings level deleted successfully",
        };
    } catch (error: any) {
        console.error("Error deleting system settings level:", error);
        const customLogData = {
            service_type: "deleteSystemSettingsLevel",
            type: "delete_system_settings_level_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to delete system settings level",
            error: error.message,
        };
    }
}

export const uploadSystemSettingsImages = async ({ file_extension, hash }: { file_extension: string, hash: string }, username: string) => {
    try {
        const key = `system_settings/badges/${Date.now()}.${file_extension}`;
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
            service_type: "uploadSystemSettingsImages",
            type: "upload_system_settings_images_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { signedUrl: "" };
    }
};
