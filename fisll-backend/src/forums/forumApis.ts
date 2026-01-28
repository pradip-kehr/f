import { Sequelize } from "sequelize";
// import { Forum, ForumLike, ForumReply, ForumFavourite, Users, ForumReplyLike, Groups, GroupMembers, Courses, } from "../../models";
import { Forum } from "../../db/models/Forum";
import { ForumLike } from "../../db/models/ForumLikes";
import { ForumReply } from "../../db/models/ForumReplies";
import { ForumFavourite } from "../../db/models/ForumFavourites";
import { Users } from "../../db/models/Users";
import { ForumReplyLike } from "../../db/models/ForumReplyLikes";
import { Groups } from "../../db/models/Groups";
import { GroupMembers } from "../../db/models/GroupMembers";
import { Courses } from "../../db/models/Courses";
import {
    CreateForumRequest,
    GetForumsRequest,
    CreateForumReplyRequest,
    GetForumDetailByIdRequest,
    uploadForumImageSignURLRequest,
    CreateForumLikeRequest,
    CreateForumFavouriteRequest,
    CreateForumReplyLikeRequest,
    UpdateForumRequest,
} from "../models/forums";
import { getOptimizedImage, PutSignedUrlFunction } from "../helper";
import { GROUP_MEMBER_ROLE, GROUP_MEMBER_STATE } from "../group/groupsType";
import { agoraAPI, STATUS } from "../comman/constance";
import { addCustomLog } from "../helper/addCustomeLog";

export async function createForum(createForumReq: CreateForumRequest, username: string) {
    try {
        console.info("req ", createForumReq);
        const {
            title,
            postDescription,
            courseId,
            userId,
            source,
            groupId,
            category,
        } = createForumReq;

        if (!title?.trim() || !postDescription?.trim() || !userId?.trim()) {
            throw new Error("Missing required fields");
        }

        if (!courseId?.trim() && !groupId?.trim()) {
            throw new Error("Missing Course Id or Group Id");
        }

        // Check if group_id and group has allowed the forum or not
        let group;
        if (groupId) {
            group = await Groups.findOne({ where: { id: groupId } });
            const current_member = await GroupMembers.findOne({
                where: {
                    user_id: userId,
                    group_id: groupId,
                    state: GROUP_MEMBER_STATE.JOINED,
                },
            });

            if (!group?.allow_forum) {
                return {
                    success: false,
                    message: "This group has disabled the forum.",
                };
            }

            if (
                group.allow_forum &&
                current_member?.role === GROUP_MEMBER_ROLE.MEMBER &&
                !group?.allow_member_forum
            ) {
                return {
                    success: false,
                    message: "Group members are not allowed to create forum.",
                };
            }
        }

        if (!courseId?.trim() && !groupId?.trim()) {
            throw new Error("Missing Course Id or Group Id");
        }

        await Forum.create({
            title,
            post_description: postDescription,
            ...(courseId && { course_id: courseId }),
            ...(groupId && { group_id: groupId }),
            ...(category && { category }),
            user_id: userId,
            internal_process_status: source ? STATUS.processing.value : STATUS.complete.value,
            ...(source && { source }),
        });

        if (groupId) {
            const userData = await Users.findOne({ where: { id: userId } });
            const user = userData?.toJSON()
            const createForumMsg = await agoraAPI(
                `/messages/chatgroups`,
                {
                    from: user?.agora_user_id,
                    to: [group?.agora_channel_id],
                    type: "txt",
                    need_group_ack: false,
                    need_sync: true,
                    body: {
                        msg: `created forum ${title} in the group`
                    },
                    roam_ignore_users: [],
                    ext: {
                        type: "system_add_member",
                        actor_id: user?.agora_user_id,
                        actor_name: user?.display_name,
                        user_id: user?.id
                    },
                    routetype: "ROUTE_ROAM"
                },
                { method: "POST" }
            )
            console.info(createForumMsg, "createForumMsg");
        }

        return { success: true, message: "Forum created successfully" };
    } catch (error: any) {
        console.error("Error creating forum:", error);
        const customLogData = {
            service_type: "createForum",
            type: "create_forum_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            error: error?.message || "Failed to create forum",
            message: error?.message || "Failed to create forum"
        };
    }
}

export async function updateForum(updateForumReq: UpdateForumRequest, username: string) {
    try {
        console.info("req ", updateForumReq);
        const {
            forumId,
            title,
            postDescription,
            courseId,
            userId,
            source,
            groupId,
            category,
        } = updateForumReq;

        if (!forumId) {
            throw new Error("Missing required forumId fields");
        }

        // if (!title?.trim() || !postDescription?.trim() || !userId?.trim()) {
        //     throw new Error("Missing required fields");
        // }

        // if (!courseId?.trim() && !groupId?.trim()) {
        //     throw new Error("Missing Course Id or Group Id");
        // }

        // Check if group_id and group has allowed the forum or not
        if (groupId) {
            const group = await Groups.findOne({ where: { id: groupId } });
            const current_member = await GroupMembers.findOne({
                where: {
                    user_id: userId,
                    group_id: groupId,
                    state: GROUP_MEMBER_STATE.JOINED,
                },
            });

            if (!group?.allow_forum) {
                return {
                    success: false,
                    message: "This group has disabled the forum.",
                };
            }

            if (
                group.allow_forum &&
                current_member?.role === GROUP_MEMBER_ROLE.MEMBER &&
                !group?.allow_member_forum
            ) {
                return {
                    success: false,
                    message: "Group members are not allowed to update forum.",
                };
            }
        }

        // if (!courseId?.trim() && !groupId?.trim()) {
        //     throw new Error("Missing Course Id or Group Id");
        // }

        await Forum.update(
            {
                ...(title && { title }),
                ...(postDescription && { post_description: postDescription }),
                ...(courseId && { course_id: courseId }),
                ...(groupId && { group_id: groupId }),
                ...(category && { category }),
                ...(userId && { user_id: userId }),
                ...(source && { source }),
                ...(source && { internal_process_status: STATUS.processing.value }),
            },
            {
                where: {
                    id: forumId,
                },
            }
        );
        return { success: true, message: "Forum updated successfully" };
    } catch (error: any) {
        console.error("Error updating forum:", error);
        const customLogData = {
            service_type: "updateForum",
            type: "update_forum_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            error: error?.message || "Failed to update forum",
        };
    }
}

export async function deleteForum(forumId: string, username: string) {
    try {
        if (!forumId) {
            throw new Error("Missing required forumId fields");
        }

        // Check for the user
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }

        await Forum.destroy({ where: { id: forumId } });
        return { success: true, message: "Forum deleted successfully" };
    } catch (error: any) {
        console.error("Error deleting forum:", error);
        const customLogData = {
            service_type: "deleteForum",
            type: "delete_forum_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            error: error?.message || "Failed to delete forum",
        };
    }
}

export async function createForumReply(
    createForumReplyReq: CreateForumReplyRequest, username: string
) {
    try {
        console.info("req ", createForumReplyReq);
        const { comment, userId, forumId, source } = createForumReplyReq;
        if (!userId?.trim() || !forumId?.trim()) {
            throw new Error("Missing required fields");
        }
        await ForumReply.create({
            ...(comment && { comment: comment.trim() }),
            user_id: userId,
            forum_id: forumId,
            ...(source && { source, image_process_status: STATUS.processing.value }),
        });
        await Forum.increment({ reply_count: 1 }, { where: { id: forumId } });
        return { success: true, message: "Forum reply created successfully" };
    } catch (error: any) {
        console.error("Error creating forum reply:", error);
        const customLogData = {
            service_type: "createForumReply",
            type: "create_forum_reply_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            error: error?.message || "Failed to create forum reply",
        };
    }
}

export async function createForumLike(
    createForumLikeReq: CreateForumLikeRequest, username: string
) {
    try {
        const { userId, forumId } = createForumLikeReq;
        if (!userId?.trim() || !forumId?.trim()) {
            throw new Error("Missing required fields");
        }

        const existingLike = await ForumLike.findOne({
            where: {
                user_id: userId,
                forum_id: forumId,
            },
        });

        if (existingLike) {
            await existingLike.destroy({
                force: true,
            });
            await Forum.decrement({ like_count: 1 }, { where: { id: forumId } });
            return { success: true, message: "Forum unlike successful" };
        } else {
            await ForumLike.create({
                user_id: userId,
                forum_id: forumId,
            });
            await Forum.increment({ like_count: 1 }, { where: { id: forumId } });
            return { success: true, message: "Forum liked successfully" };
        }
    } catch (error: any) {
        console.error("Error creating/updating forum like:", error);
        const customLogData = {
            service_type: "createForumLike",
            type: "create_forum_like_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            error: error?.message || "Failed to update forum like",
        };
    }
}

export async function createForumReplyLike(
    createForumReplyLikeReq: CreateForumReplyLikeRequest, username: string
) {
    try {
        const { userId, replyId } = createForumReplyLikeReq;
        if (!userId?.trim() || !replyId?.trim()) {
            throw new Error("Missing required fields");
        }

        const existing = await ForumReplyLike.findOne({
            where: {
                user_id: userId,
                reply_id: replyId,
            },
        });

        if (existing) {
            await existing.destroy({
                force: true,
            });
            return { success: true, message: "Forum reply unlike successful" };
        } else {
            await ForumReplyLike.create({
                user_id: userId,
                reply_id: replyId,
            });
            return { success: true, message: "Forum reply liked successfully" };
        }
    } catch (error: any) {
        console.error("Error creating/updating forum reply like:", error);
        const customLogData = {
            service_type: "createForumReplyLike",
            type: "create_forum_reply_like_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            error: error?.message || "Failed to update forum reply like",
        };
    }
}

export async function createForumFavourite(
    createForumFavouriteReq: CreateForumFavouriteRequest, username: string
) {
    try {
        const { userId, forumId } = createForumFavouriteReq;
        if (!userId?.trim() || !forumId?.trim()) {
            throw new Error("Missing required fields");
        }

        const existing = await ForumFavourite.findOne({
            where: {
                user_id: userId,
                forum_id: forumId,
            },
        });

        if (existing) {
            await existing.destroy({
                force: true,
            });
            return { success: true, message: "Forum removed from favourites." };
        } else {
            await ForumFavourite.create({
                user_id: userId,
                forum_id: forumId,
            });
            return { success: true, message: "Forum added to favourites." };
        }
    } catch (error: any) {
        console.error("Error updating forum favourite status:", error);
        const customLogData = {
            service_type: "createForumFavourite",
            type: "create_forum_favourite_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            error: error?.message || "Failed to update forum favourite status",
        };
    }
}

export async function getForums(getForumsReq: GetForumsRequest, username: string) {
    try {
        const userData = await Users.findOne({
            where: {
                username,
            },
        });
        const User = userData?.toJSON()
        if (!User) {
            throw new Error("User not found");
        }

        const { courseId, groupId } = getForumsReq;
        if (!courseId?.trim() && !groupId?.trim()) {
            throw new Error("Missing course id or group id");
        }
        const whereConditions: any = {
            deletedAt: null,
        };

        if (courseId) {
            whereConditions.course_id = courseId;
        }

        if (groupId) {
            whereConditions.group_id = groupId;
        }
        const forum_like_table = ForumLike.getTableName();
        const forum_favourite_table = ForumFavourite.getTableName();
        const forums = await Forum.findAll({
            where: whereConditions,
            attributes: [
                "id",
                "title",
                "post_description",
                "internal_process_status",
                "source",
                "course_id",
                "group_id",
                "createdAt",
                "reply_count",
                "like_count",
                "category",
                [
                    Sequelize.literal(
                        `(SELECT COUNT(*) FROM ${forum_like_table} as flt WHERE flt.forum_id = "Forum".id AND flt.user_id = '${User.id}') > 0`
                    ),
                    "liked",
                ],
                [
                    Sequelize.literal(
                        `(SELECT COUNT(*) FROM ${forum_favourite_table} as frt WHERE frt.forum_id = "Forum".id AND frt.user_id = '${User.id}') > 0`
                    ),
                    "is_favourite",
                ],
            ],
            include: [
                {
                    model: Users,
                    as: "user",
                    required: false,
                    attributes: [
                        "id",
                        "display_name",
                        "profile_url",
                        "first_name",
                        "last_name",
                        "about",
                    ],
                },
            ],
            group: ["Forum.id", "user.id"],
            order: [
                [Sequelize.literal('"is_favourite"'), "DESC"],
                ["createdAt", "DESC"],
            ],
            subQuery: false,
        });

        const optimizedData = forums?.map((forum: any) => {
            if (forum?.user?.profile_url) {
                forum.user.profile_url = getOptimizedImage(forum?.user?.profile_url);
            }
            if (forum?.source && forum?.source?.includes("forum")) {
                let domain = forum.internal_process_status == STATUS.complete.value ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}` : process.env.PROFILE_DOMAIN;
                forum.source = `${domain}/${forum.source}`;
            }
            return forum;
        });

        return {
            data: optimizedData,
            success: true,
            message: "Forums fetched successfully",
        };
    } catch (error: any) {
        console.error("Error fetching forums:", error);
        const customLogData = {
            service_type: "getForums",
            type: "get_forums_failed",
            data: [],
            error: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            error: error?.message || "Failed to fetch forums",
        };
    }
}

export async function getForumDetailById(
    getForumDetailByIdReq: GetForumDetailByIdRequest,
    username: string
) {
    try {
        const userData = await Users.findOne({
            where: {
                username,
            },
        });
        const User = userData?.toJSON()
        if (!User) {
            throw new Error("User not found");
        }
        const forum_like_table = ForumLike.getTableName();
        const forum_reply_like_table = ForumReplyLike.getTableName();
        const forum_reply = ForumReply.getTableName();
        const { forumId } = getForumDetailByIdReq;
        if (!forumId?.trim()) {
            throw new Error("Missing required fields");
        }
        const forum = await Forum.findByPk(forumId, {
            attributes: [
                "id",
                "title",
                "post_description",
                "course_id",
                "createdAt",
                "source",
                "reply_count",
                "like_count",
                "category",
                [
                    Sequelize.literal(
                        `(SELECT COUNT(*) FROM ${forum_like_table} as flt WHERE flt.forum_id = "Forum".id AND flt.user_id = '${User.id}') > 0`
                    ),
                    "liked",
                ],
            ],
            include: [
                {
                    model: ForumReply,
                    as: "replies",
                    required: false,
                    attributes: [
                        "id",
                        "comment",
                        "user_id",
                        "createdAt",
                        "source",
                        // Add the is_liked attribute here
                        [
                            Sequelize.literal(
                                `(SELECT COUNT(*) FROM ${forum_reply_like_table} as frlt WHERE frlt.reply_id = "replies".id AND frlt.user_id = '${User.id}') > 0`
                            ),
                            "is_liked",
                        ],
                        [
                            Sequelize.literal(
                                `(SELECT COUNT(*) FROM ${forum_reply_like_table} as frlt WHERE frlt.reply_id = "replies".id)`
                            ),
                            "like_count",
                        ],
                    ],
                    include: [
                        {
                            model: Users,
                            as: "user",
                            required: false,
                            attributes: [
                                "id",
                                "display_name",
                                "profile_url",
                                "first_name",
                                "last_name",
                                "about",
                            ],
                        },
                        {
                            model: ForumReplyLike,
                            as: "reply_likes",
                            required: false,
                            attributes: ["id", "user_id"],
                        },
                    ],
                },
                {
                    model: Users,
                    as: "user",
                    required: false,
                    attributes: [
                        "id",
                        "display_name",
                        "profile_url",
                        "first_name",
                        "last_name",
                        "about",
                    ],
                },
                {
                    model: Courses,
                    as: "course",
                    required: false,
                    attributes: ["id", "title"],
                },
                {
                    model: Groups,
                    as: "group",
                    required: false,
                    attributes: ["id", "name"],
                },
            ],
            order: [[{ model: ForumReply, as: "replies" }, "createdAt", "DESC"]],
            subQuery: false,
        });
        if (forum?.user) {
            forum.user.profile_url = getOptimizedImage(forum?.user?.profile_url);
        }
        if (forum?.source && forum?.source?.includes("forum")) {
            forum.source = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${forum.source}`;
        }

        // Apply image optimization for each reply's user
        if (forum?.replies?.length) {
            forum.replies = forum?.replies?.map((reply: any) => {
                if (reply?.user) {
                    reply.user.profile_url = getOptimizedImage(reply?.user?.profile_url);
                }
                if (reply?.source && reply?.source?.includes("forum-reply")) {
                    reply.source = reply.image_process_status == STATUS.complete.value ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${reply.source}` : `${process.env.PROFILE_DOMAIN}/${reply.source}`;
                }
                return reply;
            });
        }

        return {
            data: forum,
            success: true,
            message: "Forum fetched successfully",
        };
    } catch (error: any) {
        console.error("Error fetching forum by id:", error);
        const customLogData = {
            service_type: "getForumDetailById",
            type: "get_forum_detail_by_id_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            error: error?.message || "Failed to fetch forum by id",
        };
    }
}

export async function uploadForumImageSignURL(uploadForumImageSignURLRequest: uploadForumImageSignURLRequest, username: string) {
    try {
        const { user_id, file_type, content_type, hash } = uploadForumImageSignURLRequest;
        const key = `forum/${user_id}-${Date.now()}.${file_type}`;
        let signedUrl = "";
        if (!["jpeg", "png", "jpg"].includes(file_type)) {
            return { signedUrl: "", file_path: "", message: "Only the jpeg, png and jpg images are allowed." };
        }
        if (["jpeg", "png", "jpg"].includes(file_type)) {
            signedUrl = await PutSignedUrlFunction({
                Bucket: process.env.FISLL_ASSETS_BUCKET!,
                Key: key,
                ContentType: content_type,
                Expires: 60,
                ContentMD5: hash
            });
        } else {
            signedUrl = await PutSignedUrlFunction({
                Bucket: process.env.FISLL_STREAMING_BUCKET!,
                Key: key,
                ContentType: content_type,
                Expires: 60,
                ContentMD5: hash
            });
        }
        return { signedUrl: signedUrl, file_path: key };
    } catch (error) {
        console.error("Error generating signed URL:", error);
        const customLogData = {
            service_type: "uploadForumImageSignURL",
            type: "upload_forum_image_sign_url_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            signedUrl: "",
            file_path: "",
            message: "Unable to generate signed url",
        };
    }
}

export async function uploadForumReplyImageSignURL(uploadForumImageSignURLRequest: uploadForumImageSignURLRequest, username: string) {
    try {
        const { user_id, file_type, content_type, hash } = uploadForumImageSignURLRequest;
        const key = `forum-reply/${user_id}-${Date.now()}.${file_type}`;
        let signedUrl = "";
        if (!["jpeg", "png", "jpg"].includes(file_type)) {
            return { signedUrl: "", file_path: "", message: "Only the jpeg, png and jpg images are allowed." };
        }
        if (["jpeg", "png", "jpg"].includes(file_type)) {
            signedUrl = await PutSignedUrlFunction({
                Bucket: process.env.FISLL_ASSETS_BUCKET!,
                Key: key,
                ContentType: content_type,
                Expires: 60,
                ContentMD5: hash
            });
        } else {
            signedUrl = await PutSignedUrlFunction({
                Bucket: process.env.FISLL_STREAMING_BUCKET!,
                Key: key,
                ContentType: content_type,
                Expires: 60,
                ContentMD5: hash
            });
        }
        return { signedUrl: signedUrl, file_path: key };
    } catch (error) {
        console.error("Error generating signed URL:", error);
        const customLogData = {
            service_type: "uploadForumReplyImageSignURL",
            type: "upload_forum_reply_image_sign_url_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            signedUrl: "",
            file_path: "",
            message: "Unable to generate signed url",
        };
    }
}
