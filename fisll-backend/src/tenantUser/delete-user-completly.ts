import { ForumReplyLike } from "../../db/models/ForumReplyLikes";
import { ForumLike } from "../../db/models/ForumLikes";
import { ForumFavourite } from "../../db/models/ForumFavourites";
import { ReelReport } from "../../db/models/ReelReport";
import { SectionProgress } from "../../db/models/SectionProgress";
import { CourseProgress } from "../../db/models/CompletedCourses";
import { CourseTasks } from "../../db/models/CourseTasks";
import { ReferralEvidence } from "../../db/models/ReferralEvidence";
import { NfcTagsHistory } from "../../db/models/NfcTagsHistory";
import { Reports } from "../../db/models/Reports";
import { Journals } from "../../db/models/Journals";
import { GroupLeaveRequests } from "../../db/models/GroupLeaveRequests";
import { CourseInstructor } from "../../db/models/CourseInstructor";
import { Pray } from "../../db/models/Pray";
import { Comments } from "../../db/models/Comments";
import { ForumReply } from "../../db/models/ForumReplies";
import { Forum } from "../../db/models/Forum";
import { ModuleSections } from "../../db/models/ModuleSections";
import { NfcTags } from "../../db/models/NfcTags";
import { ReelsHashtags } from "../../db/models/ReelsHashtags";
import { QuestionAnswer } from "../../db/models/QuestionAnswer";
import { Questions } from "../../db/models/Questionnaire";
import { CourseModuleReview } from "../../db/models/CourseModuleReview";
import { QueryCommand } from "@aws-sdk/client-dynamodb";
import { Users } from "../../db/models/Users";
import { BlockFriends } from "../../db/models/BlockFriends";
import { FriendRequest } from "../../db/models/FriendRequest";
import { ChatUsers } from "../../db/models/ChatUsers";
import { GroupMembers } from "../../db/models/GroupMembers";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { UserGamificationHistory } from "../../db/models/UserGamificationHistory";
import { CourseSubscribers } from "../../db/models/CourseSubscribers";
import { CourseModules } from "../../db/models/CourseModules";
import { Challenges } from "../../db/models/Challenges";
import { Courses } from "../../db/models/Courses";
import { Reels } from "../../db/models/Reels";
import { Op } from "sequelize";
import { UserEarnXP } from "../../db/models/UserEarnXP";
import { ReelsWatch } from "../../db/models/ReelsWatch";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { BatchWriteCommand, QueryCommandInput } from "@aws-sdk/lib-dynamodb";

const BATCH_SIZE = 25;
const queryAndBatchDelete = async ({
    tableName,
    keyCondition,
    expressionValues,
    keyMapper,
    logLabel,
    indexName
}: {
    tableName: string;
    keyCondition: string;
    expressionValues: Record<string, any>;
    keyMapper: (item: any) => Record<string, any>;
    logLabel: string;
    indexName?: string;
}) => {
    let deleted = 0;
    let lastKey: any = undefined;
    const queryInput: QueryCommandInput = {
        TableName: tableName,
        KeyConditionExpression: keyCondition,
        ExpressionAttributeValues: expressionValues,
        ExclusiveStartKey: lastKey,
    };

    if (indexName) queryInput.IndexName = indexName;
    do {
        const res = await ddbDocClient.send(
            new QueryCommand(queryInput)
        );

        if (!res.Items?.length) break;

        const deleteRequests = res.Items.map(item => ({
            DeleteRequest: { Key: keyMapper(item) },
        }));

        for (let i = 0; i < deleteRequests.length; i += BATCH_SIZE) {
            let batch = deleteRequests.slice(i, i + BATCH_SIZE);

            let response = await ddbDocClient.send(
                new BatchWriteCommand({
                    RequestItems: { [tableName]: batch },
                })
            );

            // Retry unprocessed items
            while (
                response.UnprocessedItems &&
                Object.keys(response.UnprocessedItems).length
            ) {
                response = await ddbDocClient.send(
                    new BatchWriteCommand({
                        RequestItems: response.UnprocessedItems,
                    })
                );
            }

            deleted += batch.length;
        }

        lastKey = res.LastEvaluatedKey;
    } while (lastKey);

    console.log(`[${logLabel}] deleted=${deleted}`);

    return deleted;
};

const deleteGameSharesByUserId = (id: string) =>
    queryAndBatchDelete({
        tableName: process.env.GAME_SHARE_TABLE!,
        indexName: "user_id-createdAt-index",
        logLabel: "GameShares",
        keyCondition: "user_id = :uid",
        expressionValues: { ":uid": id },
        keyMapper: item => ({
            pk: item.pk,
            sk: item.sk,
        }),
    });

const deleteReelsSharesByUserId = (id: string) =>
    queryAndBatchDelete({
        tableName: process.env.REEL_SHARE_TABLE!,
        indexName: 'user_id-createdAt-index',
        logLabel: "ReelShares",
        keyCondition: "user_id = :uid",
        expressionValues: { ":uid": id },
        keyMapper: item => ({ pk: item.pk, sk: item.sk }),
    });

const deleteReelsViewsByUserId = (id: string) =>
    queryAndBatchDelete({
        tableName: process.env.REEL_VIEWS_TABLE!,
        indexName: 'user_id-viewed_at-index',
        logLabel: "ReelViews",
        keyCondition: "user_id = :uid",
        expressionValues: { ":uid": id },
        keyMapper: item => ({ pk: item.pk, sk: item.sk }),
    });

const deleteReelsSavesByUserId = (id: string) =>
    queryAndBatchDelete({
        tableName: process.env.REEL_SAVE_TABLE!,
        indexName: 'user_id-createdAt-index',
        logLabel: "ReelSaves",
        keyCondition: "user_id = :uid",
        expressionValues: { ":uid": id },
        keyMapper: item => ({ pk: item.pk, sk: item.sk }),
    });

const deleteReelsLikesByUserId = (id: string) =>
    queryAndBatchDelete({
        tableName: process.env.REEL_LIKE_TABLE!,
        indexName: 'user_id-createdAt-index',
        logLabel: "ReelLikes",
        keyCondition: "user_id = :uid",
        expressionValues: { ":uid": id },
        keyMapper: item => ({
            reel_id: item.reel_id,
        }),
    });

const deleteCommentLikesByUserId = (id: string) =>
    queryAndBatchDelete({
        tableName: process.env.COMMENT_LIKE_TABLE!,
        logLabel: "CommentLikes",
        keyCondition: "user_id = :uid",
        expressionValues: { ":uid": id },
        keyMapper: item => ({
            comment_id: item.comment_id,
            like_id: item.like_id,
        }),
    });

const deleteCommentsByUserId = (id: string) =>
    queryAndBatchDelete({
        tableName: process.env.COMMENT_TABLE!,
        indexName: 'user_id-comment_id-index',
        logLabel: "Comments",
        keyCondition: "user_id = :uid",
        expressionValues: { ":uid": id },
        keyMapper: item => ({
            reel_id: item.reel_id,
            comment_id: item.comment_id,
        }),
    });

const deleteUserLogActivitybyUserId = (id: string) =>
    queryAndBatchDelete({
        tableName: process.env.USER_LOG_ACTIVITY_TABLE_NAME!,
        logLabel: "UserLogActivity",
        keyCondition: "user_id = :uid",
        expressionValues: { ":uid": id },
        keyMapper: item => ({
            user_id: item.user_id,
        }),
    });

const deleteNotificationsByUserId = async (id: string) => {
    const table = process.env.NOTIFICATIONS_TABLE_NAME!;

    const deleted1 = await queryAndBatchDelete({
        tableName: table,
        logLabel: "Notifications(receiver)",
        keyCondition: "receiver_id = :id",
        expressionValues: { ":id": id },
        keyMapper: i => ({ pk: i.pk, sk: i.sk }),
    });

    const deleted2 = await queryAndBatchDelete({
        tableName: table,
        logLabel: "Notifications(sender)",
        keyCondition: "sender_id = :id",
        expressionValues: { ":id": id },
        keyMapper: i => ({ pk: i.pk, sk: i.sk }),
    });

    return deleted1 + deleted2;
};

const deleteWithLog = async (
    phase: string,
    label: string,
    model: any,
    options: any
) => {
    const deleted = await model.destroy(options);

    console.log(
        `[${phase}] ${label} → deleted: ${deleted}`
    );

    return deleted;
};
const runPhase = async (
    phase: string,
    fn: () => Promise<void>
): Promise<void> => {
    console.log(`---${phase} START---`);
    await fn();
    console.log(`---${phase} END---`);
    return;
};

export const deleteUserCompletely = async (userReq: { id: string }) => {
    try {
        const { id } = userReq
        const userData = await Users.findOne({ where: { id }, attributes: ['id'] });
        const user = userData?.toJSON()
        if (!user) {
            console.log("---User not found---")
            return {
                success: false,
                message: "User not found",
            };
        }
        await runPhase("PHASE 1", async () => {
            await Promise.all([
                deleteWithLog("PHASE 1", "Pray", Pray, { where: { user_id: id } }),
                deleteWithLog("PHASE 1", "BlockFriends", BlockFriends, {
                    where: { [Op.or]: [{ user_id: id }, { blocked_user_id: id }] },
                }),
                deleteWithLog("PHASE 1", "FriendRequest", FriendRequest, {
                    where: { [Op.or]: [{ sender_id: id }, { receiver_id: id }] },
                }),
                deleteWithLog("PHASE 1", "Reports", Reports, {
                    where: { actor_id: id },
                }),
                deleteWithLog("PHASE 1", "Journals", Journals, {
                    where: { created_by: id },
                }),
                deleteWithLog("PHASE 1", "ChatUsers", ChatUsers, {
                    where: { [Op.or]: [{ actor_id: id }, { target_user_id: id }] },
                }),
            ]);
        });

        await runPhase("PHASE 2", async () => {
            await Promise.all([
                deleteWithLog("PHASE 2", "NfcTagsHistory", NfcTagsHistory, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 2", "GroupMembers", GroupMembers, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 2", "GroupLeaveRequests", GroupLeaveRequests, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 2", "ForumFavourite", ForumFavourite, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 2", "ForumLike", ForumLike, {
                    where: { user_id: id },
                }),
            ]);
        });
        await runPhase("PHASE 3", async () => {
            await Promise.all([
                deleteWithLog("PHASE 3", "ForumReplyLike", ForumReplyLike, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 3", "ReelReport", ReelReport, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 3", "ReelsHashtags", ReelsHashtags, {
                    where: { created_by: id },
                }),
                deleteWithLog("PHASE 3", "Comments", Comments, {
                    where: { created_by: id },
                }),
                deleteWithLog("PHASE 3", "CourseInstructor", CourseInstructor, {
                    where: {
                        [Op.or]: [{ user_id: id }, { created_by: id }],
                    }
                })
            ]);
        });
        await runPhase("PHASE 4", async () => {
            await Promise.all([
                deleteWithLog("PHASE 4", "CourseProgress", CourseProgress, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 4", "GamiFicationProgress", GamiFicationProgress, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 4", "NfcTags", NfcTags, {
                    where: { created_by: id },
                }),
                deleteWithLog("PHASE 4", "UserGamificationHistory", UserGamificationHistory, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 4", "CourseSubscribers", CourseSubscribers, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 4", "QuestionAnswer", QuestionAnswer, {
                    where: { user_id: id },
                }),
            ]);
        });
        const [moduleSections, courseModules, courses, challenges] = await Promise.all([
            ModuleSections.findAll({ where: { created_by: id } }),
            CourseModules.findAll({ where: { created_by: id } }),
            Courses.findAll({ where: { created_by: id } }),
            Challenges.findAll({ where: { created_by: id } })

        ])
        const sectionIds = moduleSections.map((section) => section.id)
        const moduleIds = courseModules.map((module) => module.id)
        const courseIds = courses.map((course) => course.id)
        const challengeIds = challenges.map((challenge) => challenge.id)

        const reels = await Reels.findAll({
            where: {
                [Op.or]: {
                    created_by: id,
                    challenge_id: { [Op.in]: challengeIds },
                    course_id: { [Op.in]: courseIds }
                }
            }
        })
        const reelsIds = reels.map((reel) => reel.id)

        await Promise.all([
            Questions.destroy({ where: { section_id: { [Op.in]: sectionIds } } }),
            CourseTasks.destroy({
                where: {
                    [Op.or]: [
                        { section_id: { [Op.in]: sectionIds } },
                        { module_id: { [Op.in]: moduleIds } },
                        { course_id: { [Op.in]: courseIds } },
                        { user_id: id },
                    ]
                }
            }),
            SectionProgress.destroy({
                where: {
                    [Op.or]: [
                        { section_id: { [Op.in]: sectionIds } },
                        { user_id: id },
                    ]
                }
            }),
            UserEarnXP.destroy({
                where: {
                    [Op.or]: [
                        { module_id: { [Op.in]: moduleIds } },
                        { challenge_id: { [Op.in]: challengeIds } },
                        { user_id: id },
                    ]
                }
            }),
            ReferralEvidence.destroy({
                where: {
                    [Op.or]: [
                        { section_id: { [Op.in]: sectionIds } },
                        { module_id: { [Op.in]: moduleIds } },
                        { course_id: { [Op.in]: courseIds } },
                        { user_id: id },
                    ]
                }
            }),
            ModuleSections.destroy({
                where: {
                    [Op.or]: [
                        { module_id: { [Op.in]: moduleIds } },
                        { created_by: id },
                    ]
                }
            }),
            CourseModuleReview.destroy({
                where: {
                    [Op.or]: [
                        { module_id: { [Op.in]: moduleIds } },
                        { created_by: id },
                        { user_id: id },
                    ]
                }
            }),

        ])

        await runPhase("PHASE 6", async () => {
            await Promise.all([
                deleteWithLog("PHASE 6", "ForumReply", ForumReply, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 6", "CourseModules", CourseModules, {
                    where: {
                        [Op.or]: [
                            { course_id: { [Op.in]: courseIds } },
                            { created_by: id },
                        ]
                    }
                }),
                deleteWithLog("PHASE 6", "ReelsWatch", ReelsWatch, {
                    where: { [Op.or]: [{ user_id: id }, { reel_id: { [Op.in]: reelsIds } }] }
                }),
            ]);
        });

        await Reels.destroy({ where: { [Op.or]: [{ id: { [Op.in]: reelsIds } }, { created_by: id }, { challenge_id: { [Op.in]: challengeIds } }, { course_id: { [Op.in]: courseIds } }] } })

        await runPhase("PHASE 7", async () => {
            await Promise.all([
                deleteWithLog("PHASE 7", "Forum", Forum, {
                    where: { user_id: id },
                }),
                deleteWithLog("PHASE 7", "Courses", Courses, {
                    where: { created_by: id },
                }),
            ]);
        });

        await runPhase("PHASE 8", async () => {
            await Promise.all([
                deleteWithLog("PHASE 8", "Challenges", Challenges, {
                    where: {
                        [Op.or]: [
                            { course_id: { [Op.in]: courseIds } },
                            { created_by: id },
                        ]
                    },
                }),
            ]);
        });

        await runPhase("PHASE 9", async () => {
            await Promise.all([
                deleteGameSharesByUserId(id),
                deleteReelsSharesByUserId(id),
                deleteReelsViewsByUserId(id),
            ]);
        });

        await runPhase("PHASE 10", async () => {
            await Promise.all([
                deleteReelsSavesByUserId(id),
                deleteReelsLikesByUserId(id),
                deleteCommentLikesByUserId(id),
            ]);
        });

        await runPhase("PHASE 11", async () => {
            await Promise.all([
                deleteCommentsByUserId(id),
                deleteUserLogActivitybyUserId(id),
                deleteNotificationsByUserId(id),
            ]);
        });

        await runPhase("PHASE 12", async () => {
            await Users.destroy({ where: { id } });
        });

        console.log("---User deleted completely---", id);
        return { success: true, message: "User deleted successfully" };
    } catch (error) {
        console.error("---User delete failed---", error);
        return {
            success: false,
            message: "Something went wrong",
        };
    }
}