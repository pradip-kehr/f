import { Op, fn, col } from "sequelize";
// import { Challenges, Courses, NfcTags, Reels, Users } from "../../models";
import { Challenges } from "../../db/models/Challenges";
import { Courses } from "../../db/models/Courses";
import { NfcTags } from "../../db/models/NfcTags";
import { Reels } from "../../db/models/Reels";
import { Users } from "../../db/models/Users";
import { getCourseThumbnailUrl, getOptimizedImage, getThumbnailUrlFromStreamUrl, updateBranchIONfcDeepLink } from "../helper";
import { getNfcTagsRequest, NFCTagRequest, TARGET_TYPE } from "./nfcTagsType";
import { createBranchIONfcLink } from "../helper";
import { NfcTagsHistory } from "../../db/models/NfcTagsHistory";
import { addCustomLog } from "../helper/addCustomeLog";
import { SystemSettingsBadges } from "../../db/models/SystemSettingsBadges";
import { SystemSettingsSubTitle } from "../../db/models/SystemSettingsSubTitle";
import { SystemSettingsXp } from "../../db/models/SystemSettingsXp";
import { UserGamificationHistory } from "../../db/models/UserGamificationHistory";
import { UserEarnXP } from "../../db/models/UserEarnXP";

export const createNfcTag = async (req: NFCTagRequest, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        const { token, target_type, target_id } = req;
        const nfcTag = await NfcTags.create({
            token,
            target_type,
            target_id,
            created_by: user.id,
            updated_by: user.id,
        });
        console.info("NFC Tag created successfully", nfcTag);

        let thumbnailUrl, title, nfc_challange, nfc_category;

        if (target_type === TARGET_TYPE.REEL && target_id) {
            const reel = await Reels.findOne({ where: { id: target_id } });
            if (reel) {
                thumbnailUrl = `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${reel?.thumbnail}`;
                title = reel.name;
            }
        }

        if (target_type === TARGET_TYPE.GAME && target_id) {
            const course = await Courses.findOne({ where: { id: target_id } });
            if (course) {
                thumbnailUrl = getCourseThumbnailUrl(course.thumbnail);
                title = course.title;
            }
        }

        if (target_type === TARGET_TYPE.CHALLENGE && target_id) {
            const challenge = await Challenges.findOne({ where: { id: target_id } });
            if (challenge) {
                thumbnailUrl = getCourseThumbnailUrl(challenge.thumbnail);
                title = challenge.title;
                nfc_challange = challenge.tags;
                nfc_category = ""
            }
        }

        if (target_type === TARGET_TYPE.PROFILE && target_id) {
            const profileData = await Users.findOne({ where: { id: target_id } });
            const profile = profileData?.toJSON()
            if (profile) {
                thumbnailUrl = getOptimizedImage(profile.profile_url);
                title = `${profile.first_name} ${profile.last_name}`;
            }
        }

        if (target_type === TARGET_TYPE.BADGE && target_id) {
            const badge = await SystemSettingsBadges.findOne({ where: { id: target_id } });
            if (badge) {
                thumbnailUrl = getCourseThumbnailUrl(badge.image);
                title = badge.title;
                // nfc_challange = badge.logic_type;
            }
        }

        if (target_type === TARGET_TYPE.SUB_TITLE && target_id) {
            const sub_title = await SystemSettingsSubTitle.findOne({ where: { id: target_id } });
            if (sub_title) {
                thumbnailUrl = "";
                title = sub_title.title;
                // nfc_challange = sub_title.logic_type;

            }
        }

        if (target_type === TARGET_TYPE.XP && target_id) {
            const xp = await SystemSettingsXp.findOne({ where: { id: target_id } });
            if (xp) {
                thumbnailUrl = "";
                title = xp.name;
                // nfc_challange = xp.logic_type;

            }
        }

        // Create Branch IO URL for nfc
        const resp = await createBranchIONfcLink({
            user_id: user.id,
            nfc_id: nfcTag.id,
            nfc_token: nfcTag.token,
            target_id: nfcTag.target_id,
            target_type: nfcTag.target_type,
            thumbnailUrl: thumbnailUrl as string,
            title: title as string,
            challenge: nfc_challange,
            category: nfc_category
        });

        if (!resp.success) {
            return {
                success: false,
                message: "Failed to create Branch IO URL",
            };
        }

        await NfcTags.update({ deep_link: resp.link }, { where: { id: nfcTag.id } });

        return {
            success: true,
            message: "NFC Tag created successfully",
        }
    } catch (error) {
        console.error("Error creating NFC Tag:", error);
        const customLogData = {
            service_type: "createNfcTag",
            type: "create_nfc_tag_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to create NFC Tag",
        };
    }
}

export const updateNfcTag = async (req: NFCTagRequest, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        const { token, target_type, target_id } = req;

        // Check nfc Tag has link or not
        const nfcTag = await NfcTags.findOne({ where: { token } });

        // Update NFC Tag Branch IO Link
        let thumbnailUrl, title, nfc_challenge, nfc_category;

        if (target_type === TARGET_TYPE.REEL && target_id) {
            const reel = await Reels.findOne({ where: { id: target_id } });
            if (reel) {
                thumbnailUrl = `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${reel?.thumbnail}`;
                title = reel.name;
            }
        }

        if (target_type === TARGET_TYPE.GAME && target_id) {
            const course = await Courses.findOne({ where: { id: target_id } });
            if (course) {
                thumbnailUrl = getCourseThumbnailUrl(course.thumbnail);
                title = course.title;
            }
        }

        if (target_type === TARGET_TYPE.CHALLENGE && target_id) {
            const challenge = await Challenges.findOne({ where: { id: target_id } });
            if (challenge) {
                thumbnailUrl = getCourseThumbnailUrl(challenge.thumbnail);
                title = challenge.title;
                nfc_challenge = challenge.tags;
                nfc_category = ""
            }
        }

        if (target_type === TARGET_TYPE.PROFILE && target_id) {
            const profileData = await Users.findOne({ where: { id: target_id } });
            const profile = profileData?.toJSON()
            if (profile) {
                thumbnailUrl = getOptimizedImage(profile.profile_url);
                title = `${profile.first_name} ${profile.last_name}`;
            }
        }

        if (target_type === TARGET_TYPE.BADGE && target_id) {
            const badge = await SystemSettingsBadges.findOne({ where: { id: target_id } });
            if (badge) {
                thumbnailUrl = process.env.PROFILE_DOMAIN + "/" + badge?.image;
                title = badge.title;
                // nfc_challange = badge.logic_type;
            }
        }

        if (target_type === TARGET_TYPE.SUB_TITLE && target_id) {
            const sub_title = await SystemSettingsSubTitle.findOne({ where: { id: target_id } });
            if (sub_title) {
                thumbnailUrl = "";
                title = sub_title.title;
                // nfc_challange = sub_title.logic_type;

            }
        }

        if (target_type === TARGET_TYPE.XP && target_id) {
            const xp = await SystemSettingsXp.findOne({ where: { id: target_id } });
            if (xp) {
                thumbnailUrl = "";
                title = xp.name;
                // nfc_challange = xp.logic_type;

            }
        }
        // Update branch IO deep link
        const resp = await updateBranchIONfcDeepLink(user.id, nfcTag?.deep_link as string, {
            user_id: user.id,
            nfc_id: nfcTag?.id as string,
            nfc_token: req.token,
            target_id: req.target_id,
            target_type: req.target_type,
            thumbnailUrl: thumbnailUrl as string,
            title: title as string,
            challenge: nfc_challenge,
            category: nfc_category
        });

        if (!resp.success) {
            return {
                success: false,
                message: "Failed to update Branch IO URL",
            };
        }

        await NfcTags.update({
            token,
            target_type,
            target_id,
            updated_by: user.id,
            deep_link: resp.link
        }, {
            where: {
                token: req.token
            },
        });

        console.info("NFC Tag updated successfully", nfcTag);
        return {
            success: true,
            message: "NFC Tag updated successfully",
        };
    } catch (error) {
        console.error("Error updating NFC Tag:", error);
        const customLogData = {
            service_type: "updateNfcTag",
            type: "update_nfc_tag_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to update NFC Tag",
        };
    }
}

export const getNfcTags = async (getNfcTagsRequest: getNfcTagsRequest, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }

        const nfcTagsTotal = await NfcTags.count();
        const nfcTags = await NfcTags.findAll({
            include: [
                {
                    model: Reels,
                    as: "reel",
                    attributes: ["id", "name", "thumbnail"],
                },
                {
                    model: Courses,
                    as: "course",
                    attributes: ["id", "title", "thumbnail"],
                },
                {
                    model: Challenges,
                    as: "challenge",
                    attributes: ["id", "title"],
                },
                {
                    model: Users,
                    as: "profile",
                    attributes: ["id", "first_name", "last_name", "email", "username", "profile_url"],
                },
                {
                    model: SystemSettingsBadges,
                    as: "badge",
                    attributes: ["id", "title", "image"],
                },
                {
                    model: SystemSettingsSubTitle,
                    as: "subtitle",
                    attributes: ["id", "title", "description"],
                },
                {
                    model: SystemSettingsXp,
                    as: "xp",
                    attributes: ["id", "name"],
                }
            ],
            limit: getNfcTagsRequest.pageSize,
            offset: (getNfcTagsRequest.page - 1) * getNfcTagsRequest.pageSize,
            where: {
                ...(getNfcTagsRequest.search ? {
                    [Op.or]: [
                        {
                            token: {
                                [Op.like]: `%${getNfcTagsRequest.search}%`,
                            }
                        },
                    ]
                } : {}),
            },
            order: [
                ['createdAt', 'DESC']
            ]
        });
        const nfcTagsData = [];
        for (const nfcTag of nfcTags) {
            const data = nfcTag.get({ plain: true });
            if (data?.reel) {
                data.reel.thumbnail = `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${data.reel?.thumbnail}`;
            }
            if (data?.course) {
                console.info(data?.course, "Data Course");
                data.course.thumbnail = data?.course?.thumbnail ? getCourseThumbnailUrl(data?.course?.thumbnail || "") : getThumbnailUrlFromStreamUrl(data?.course?.video_url || "");
                console.info(data?.course?.thumbnail, "Course THumbnail");
            }
            if (data?.profile?.profile_url) {
                data.profile.profile_url = getOptimizedImage(data?.profile?.profile_url);
            }
            if (data?.badge?.image) {
                data.badge.image = process.env.PROFILE_DOMAIN + "/" + data?.badge?.image;
            }
            nfcTagsData.push(data);
        }
        console.info("nfctags data", JSON.stringify(nfcTagsData));
        return {
            success: true,
            message: "NFC Tags fetched successfully",
            data: nfcTags,
            total: nfcTagsTotal,
            page: getNfcTagsRequest.page,
            pageSize: getNfcTagsRequest.pageSize,
        };
    } catch (error) {
        console.error("Error fetching NFC Tags:", error);
        const customLogData = {
            service_type: "getNfcTags",
            type: "get_nfc_tags_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to fetch NFC Tags",
            data: [],
            page: getNfcTagsRequest.page,
            pageSize: getNfcTagsRequest.pageSize,
            total: 0
        };
    }
}

export const getNfcTagDetail = async (id: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }

        const nfcTag = await NfcTags.findOne({
            where: { id },
            include: [
                { model: Reels, as: "reel", attributes: ["id", "name", "thumbnail"] },
                { model: Courses, as: "course", attributes: ["id", "title", "thumbnail", "video_url"] },
                { model: Challenges, as: "challenge", attributes: ["id", "title"] },
                { model: Users, as: "profile", attributes: ["id", "first_name", "last_name", "email", "username", "profile_url"] },
                { model: SystemSettingsBadges, as: "badge", attributes: ["id", "title", "image"] },
                { model: SystemSettingsSubTitle, as: "subtitle", attributes: ["id", "title", "description"] },
                { model: SystemSettingsXp, as: "xp", attributes: ["id", "name"] }
            ]
        });

        if (!nfcTag) {
            return {
                success: false,
                message: "NFC Tag not found",
            };
        }

        const data = nfcTag.get({ plain: true });

        if (data?.reel?.thumbnail) {
            data.reel.thumbnail = `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${data.reel.thumbnail}`;
        }
        if (data?.course) {
            data.course.thumbnail = data.course.thumbnail ? getCourseThumbnailUrl(data.course.thumbnail) : getThumbnailUrlFromStreamUrl(data.course.video_url || "");
        }
        if (data?.profile?.profile_url) {
            data.profile.profile_url = getOptimizedImage(data.profile.profile_url);
        }
        if (data?.badge?.image) {
            data.badge.image = process.env.PROFILE_DOMAIN + "/" + data.badge.image;
        }
        const history = await NfcTagsHistory.findAll({
            attributes: [
                [fn('date', col('createdAt')), 'date'],
                [fn('count', col('id')), 'count']
            ],
            where: { nfc_tag_id: id },
            group: [fn('date', col('createdAt'))],
            order: [[fn('date', col('createdAt')), 'DESC']],
            raw: true,
        });
        data.history = history;
        return {
            success: true,
            message: "NFC Tag detail fetched successfully",
            data,
        };
    } catch (error) {
        console.error("Error fetching NFC Tag detail:", error);
        const customLogData = {
            service_type: "getNfcTagDetail",
            type: "get_nfc_tag_detail_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to fetch NFC Tag detail",
        };
    }
};

export const deleteNfcTag = async (ids: string[], username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }

        const deletedCount = await NfcTags.destroy({
            where: {
                id: {
                    [Op.in]: ids
                }
            },
            force: true,
        });
        console.info(`${deletedCount} NFC Tags deleted successfully.`);
        return {
            success: true,
            message: "NFC Tags deleted successfully.",
        };
    } catch (error) {
        console.error("Error deleting NFC Tag:", error);
        const customLogData = {
            service_type: "deleteNfcTag",
            type: "delete_nfc_tag_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to delete NFC Tag",
        };
    }
}

export const validateNfcTag = async ({ token, device_id, device_type, device_version }: { token: string, device_id?: string, device_type?: string, device_version?: string }, username: string) => {
    try {
        if (!token) {
            return {
                success: false,
                message: "Token is required",
                link: null
            };
        }

        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }

        const tags = await NfcTags.findOne({
            where: { token },
            include: [
                {
                    model: Users,
                    as: "profile"
                }
            ],
            // raw: true,
            nest: true
        }) as any;
        const nfcTags = tags.toJSON();
        console.info("NFC Tag found:", nfcTags);
        if (!nfcTags) {
            return {
                success: false,
                message: "NFC Tag not found",
                link: null
            };
        }

        const isGamificationType =
            nfcTags.target_type === TARGET_TYPE.BADGE ||
            nfcTags.target_type === TARGET_TYPE.SUB_TITLE ||
            nfcTags.target_type === TARGET_TYPE.XP;

        if (isGamificationType && nfcTags.target_id) {
            const availableBadge = await UserGamificationHistory.findOne({
                where: {
                    user_id: user.id,
                    type_id: nfcTags.target_id,
                    type: nfcTags.target_type,
                },
                attributes: ['id'],
            });

            if (availableBadge) {
                return {
                    success: false,
                    message: "NFC Tag already used",
                    data: null
                };
            }

            await UserGamificationHistory.create({
                user_id: user.id,
                type_id: nfcTags.target_id,
                type: nfcTags.target_type,
            });
        }


        // Increment the tap count.
        await NfcTagsHistory.create({
            nfc_tag_id: nfcTags.id,
            token,
            device_id,
            device_version,
            device_type,
            user_id: user.id
        });
        await NfcTags.increment({ tap_count: 1 }, { where: { id: nfcTags.id } });

        let nfc_challenge, nfc_category;
        if (nfcTags.target_type === TARGET_TYPE.CHALLENGE && nfcTags.target_id) {
            const challenge = await Challenges.findOne({ where: { id: nfcTags.target_id } });
            if (challenge) {
                nfc_challenge = challenge.tags;
                nfc_category = ""
            }
        }

        let thumbnailUrl, title;
        if (nfcTags.target_type === TARGET_TYPE.BADGE && nfcTags.target_id) {
            const badge = await SystemSettingsBadges.findOne({ where: { id: nfcTags.target_id } });
            if (badge) {
                thumbnailUrl = process.env.PROFILE_DOMAIN + "/" + badge.image;
                title = badge.title;
            }
        }

        let subtitle;
        if (nfcTags.target_type === TARGET_TYPE.SUB_TITLE && nfcTags.target_id) {
            const sub_title = await SystemSettingsSubTitle.findOne({ where: { id: nfcTags.target_id } });
            if (sub_title) {
                subtitle = sub_title.title;

            }
        }

        let earned_xp, ex_name, ex_id;
        if (nfcTags.target_type === TARGET_TYPE.XP && nfcTags.target_id) {
            const isxp = await SystemSettingsXp.findOne({ where: { id: nfcTags.target_id } });
            if (isxp) {
                await UserEarnXP.create({ user_id: user.id, earned_xp: isxp.xp_points, gamification_xp_id: isxp.id });
                await Users.increment({ xp_points: isxp.xp_points }, { where: { id: user.id } });
                earned_xp = isxp.xp_points;
                ex_name = isxp.name;
                ex_id = isxp.id;
            }

        }

        const data = {
            type: nfcTags.target_type,
            ...(nfcTags.target_type === TARGET_TYPE.REEL && { reel_id: nfcTags.target_id }),
            ...(nfcTags.target_type === TARGET_TYPE.GAME && { type: 'course', course_id: nfcTags.target_id }),
            ...(nfcTags.target_type === TARGET_TYPE.CHALLENGE && { hashtag: nfc_challenge, category: nfc_category }),
            ...(nfcTags.target_type === TARGET_TYPE.PROFILE && {
                type: 'referral',
                referreal_code: nfcTags?.profile?.referral_code,
                id: nfcTags.target_id,
                user_id: nfcTags.target_id,
                userData: nfcTags?.profile
            }),
            ...(nfcTags.target_type === TARGET_TYPE.BADGE && { thumbnailUrl, title }),
            ...(nfcTags.target_type === TARGET_TYPE.SUB_TITLE && { subtitle }),
            ...(nfcTags.target_type === TARGET_TYPE.XP && { earned_xp, ex_name, ex_id }),
            token,
            deep_link: nfcTags.deep_link
        }

        return {
            success: true,
            message: "NFC Tag validated successfully",
            data
        };
    } catch (error) {
        console.error("Error validating NFC Tag:", error);
        const customLogData = {
            service_type: "validateNfcTag",
            type: "validate_nfc_tag_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to validate NFC Tag",
            data: null
        };
    }
}
