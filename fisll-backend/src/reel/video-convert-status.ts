import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
// import { Reels, ModuleSections, Courses, Challenges, ReferralEvidence } from "../../models";
import { Reels } from "../../db/models/Reels";
import { ModuleSections } from "../../db/models/ModuleSections";
import { Courses } from "../../db/models/Courses";
import { Challenges } from "../../db/models/Challenges";
import { ReferralEvidence } from "../../db/models/ReferralEvidence";
import { updateChallengeXp } from "../challengeService/challengeExEarnApI";
import { STATUS } from "../comman/constance";
import { updateCourseTask } from "../starterprograms/update-course-task";
import { MODULE_METRICS, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";
export const handler = async (event: MediaConvertJobStateChangeEvent) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    try {
        let streamingUrl = event?.detail?.outputGroupDetails?.[0]?.playlistFilePaths?.[0];
        let status = event?.detail?.status === "COMPLETE" ? STATUS.active.value : STATUS.error.value
        const file_url = event?.detail?.userMetadata?.file_name;
        const req_type = event?.detail?.userMetadata?.type;
        if (!!streamingUrl && event?.detail?.status === "COMPLETE") {
            status = STATUS.active.value;
            streamingUrl = streamingUrl.replace("s3://", "").replace(`${process.env.FISLL_STREAMING_BUCKET!}/`, "");
        } else {
            status = STATUS.error.value;
        }
        if (req_type === "reel-thumbnail-generation") {
            const streamingUrl = event?.detail?.userMetadata?.output_file_path;
            await updateReelThumbnailStatus(streamingUrl, status, file_url);
        } else if (file_url?.includes("reels")) {
            await updateReelStatus(streamingUrl, status, file_url);
        } else if (file_url?.includes("course_task")) {
            await updateCourseTaskStatus(streamingUrl, status, file_url);
        } else if (file_url?.includes("intro-course")) {
            await updateCourseIntroVideoStatus(streamingUrl, status, file_url)
        } else if (file_url?.includes("course")) {
            await updateCourseStatus(streamingUrl, status, file_url)
        } else if (file_url?.includes("challenge-intro")) {
            await updateChallengeIntroVideoStatus(streamingUrl, status, file_url)
        } else if (file_url?.includes("challenge")) {
            await updateReelStatus(streamingUrl, status == STATUS.active.value ? 'in_review' : status, file_url);
        } else if (file_url?.includes("referral_evidence")) {
            await updateReferralEvidenceStatus(streamingUrl, status, file_url);
        }
    } catch (error) {
        console.error("failed to update video convert status", error)
    }
}

const updateReferralEvidenceStatus = async (streamingUrl: string, status: string, file_url: string) => {
    try {
        await ReferralEvidence.update({
            source: streamingUrl,
            status: status === "active" ? STATUS.uploaded.value : status,
            thumbnail: streamingUrl.replace(".m3u8", ".0000000.jpg"),
        }, {
            where: {
                source: file_url,
            },
        });
    } catch (error) {
        console.error("updateReferralEvidenceStatus error", error);
    }

}

const updateReelThumbnailStatus = async (streamingUrl: string, _status: string, file_url: string) => {
    try {
        await Reels.update({
            thumbnail: streamingUrl,
        }, {
            where: {
                videoUrl: file_url,
            },
        });
    } catch (error) {
        console.error("updateReelThumbnailStatus error", error);
    }

}
const updateReelStatus = async (streamingUrl: string, status: string, file_url: string) => {
    const reel = await Reels.findOne({
        where: {
            videoUrl: file_url,
        },
    });
    if (reel?.challenge_id) {
        const challenge = await Challenges.findOne({
            where: {
                id: reel?.challenge_id,
            },
        });
        if (!challenge?.auto_approve && challenge?.created_by !== reel?.created_by) {
            status = STATUS.in_review.value;
        } else if (challenge?.created_by !== reel?.created_by) {
            await updateChallengeXp(reel?.challenge_id, reel?.created_by);
        }
    }
    await Reels.update({
        status: status,
        streamingUrl: streamingUrl,
        // thumbnail: streamingUrl.replace(".m3u8", ".0000000.jpg"),
    }, {
        where: {
            videoUrl: file_url,
        },
    });
    const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
    const sqs = new SQSClient({ region: process.env.AWS_REGION });
    if (status === STATUS.active.value) {
        const params = {
            MessageBody: JSON.stringify({
                reel_id: reel?.id,
                user_id: reel?.created_by,
                event: "TOTAL_REELS_UPLOADED",
                version: "1.0",
                occurredAt: new Date().toISOString(),
                type: SYSTEM_SETTINGS_TYPES.LEVELS,
                module: MODULE_METRICS.reels.key,
                metric: MODULE_METRICS.reels.metrics.total_uploads.key,
            }),
            QueueUrl: gamificationLevelQueueUrl,
        };
        try {
            await sqs.send(new SendMessageCommand(params));
        } catch (error) {
            console.error("failed to update video convert status", error)
        }
    }

    if (status === STATUS.active.value && reel?.is_challenge) {

        const paramsJoinChallenge = {
            MessageBody: JSON.stringify({
                reel_id: reel?.id,
                user_id: reel?.created_by,
                event: "JOIN_CHALLENGE",
                version: "1.0",
                occurredAt: new Date().toISOString(),
                type: SYSTEM_SETTINGS_TYPES.LEVELS,
                module: MODULE_METRICS.challenge.key,
                metric: MODULE_METRICS.challenge.metrics.join_challenges.key,
                challenge_id: reel?.challenge_id,
                hashtags: reel?.tags,
            }),
            QueueUrl: gamificationLevelQueueUrl,
        };
        try {
            await sqs.send(new SendMessageCommand(paramsJoinChallenge));
        } catch (error) {
            console.error("ParamsJoinChallenge convert status", error)
        }

        const paramsHashtagsUsed = {
            MessageBody: JSON.stringify({
                reel_id: reel?.id,
                user_id: reel?.created_by,
                event: "HASHTAGS_USED",
                version: "1.0",
                occurredAt: new Date().toISOString(),
                type: SYSTEM_SETTINGS_TYPES.LEVELS,
                module: MODULE_METRICS.challenge.key,
                metric: MODULE_METRICS.challenge.metrics.hashtags_used.key,
                challenge_id: reel?.challenge_id,
                hashtags: reel?.tags,
            }),
            QueueUrl: gamificationLevelQueueUrl,
        };
        try {
            await sqs.send(new SendMessageCommand(paramsHashtagsUsed));
        } catch (error) {
            console.error("ParamsHashtagsUsed convert status", error)
        }
        if (!!reel?.challenge_id) {
            const specific_challenges = {
                MessageBody: JSON.stringify({
                    reel_id: reel?.id,
                    user_id: reel?.created_by,
                    event: "SPECIFIC_CHALLENGE_COMPLETED",
                    version: "1.0",
                    occurredAt: new Date().toISOString(),
                    type: SYSTEM_SETTINGS_TYPES.LEVELS,
                    module: MODULE_METRICS.challenge.key,
                    metric: MODULE_METRICS.challenge.metrics.specific_challenges.key,
                    challenge_id: reel?.challenge_id,
                    hashtags: reel?.tags,
                }),
                QueueUrl: gamificationLevelQueueUrl,
            };
            try {
                await sqs.send(new SendMessageCommand(specific_challenges));
            } catch (error) {
                console.error("Specific Challenges convert status", error)
            }
        }
        if (!!reel?.tags) {
            const specific_hashtags_used = {
                MessageBody: JSON.stringify({
                    reel_id: reel?.id,
                    user_id: reel?.created_by,
                    event: "SPECIFIC_HASHTAGS_USED",
                    version: "1.0",
                    occurredAt: new Date().toISOString(),
                    type: SYSTEM_SETTINGS_TYPES.LEVELS,
                    module: MODULE_METRICS.challenge.key,
                    metric: MODULE_METRICS.challenge.metrics.specific_hashtags_used.key,
                    challenge_id: reel?.challenge_id,
                    hashtags: reel?.tags,
                }),
                QueueUrl: gamificationLevelQueueUrl,
            };
            try {
                await sqs.send(new SendMessageCommand(specific_hashtags_used));
            } catch (error) {
                console.error("Specific Hashtags Used convert status", error)
            }
        }
    }

}

const updateCourseStatus = async (streamingUrl: string, status: string, file_url: string) => {
    await ModuleSections.update({
        internal_process_status: status === STATUS.active.value ? STATUS.complete.value : status,
        source: streamingUrl,
    }, {
        where: {
            source: file_url,
        },
    });

}

const updateCourseTaskStatus = async (streamingUrl: string, status: string, file_url: string) => {
    await updateCourseTask({
        inputKey: file_url,
        valid_content_status: status == STATUS.active.value ? STATUS.approved.value : STATUS.rejected.value,
        comment: status == STATUS.active.value ? "" : "Processing Failed",
        status: status == STATUS.active.value ? STATUS.in_review.value : status,
        exrtaField: {
            source: streamingUrl,
            thumbnail: streamingUrl.replace(".m3u8", ".0000000.jpg"),
        }
    });
    // await CourseTasks.update({
    //     status: status == STATUS.active.value ? 'in_review' : status,
    //     source: streamingUrl,
    //     thumbnail: streamingUrl.replace(".m3u8", ".0000000.jpg"),
    // }, {
    //     where: {
    //         source: file_url,
    //     },
    // });
}

const updateCourseIntroVideoStatus = async (streamingUrl: string, status: string, file_url: string) => {
    try {
        await Courses.update({
            internal_process_status: status === STATUS.active.value ? STATUS.complete.value : status,
            video_url: streamingUrl,
            deep_link: JSON.stringify({ updated: true })
        }, {
            where: {
                video_url: file_url,
            },
        });
    } catch (error) {
        console.error("updateCourseIntroVideoStatus Error", error);
    }
}

const updateChallengeIntroVideoStatus = async (streamingUrl: string, status: string, file_url: string) => {
    try {
        await Challenges.update({
            internal_status: status === STATUS.active.value ? STATUS.complete.value : status,
            video_url: streamingUrl,
        }, {
            where: {
                video_url: file_url,
            },
        });
    } catch (error) {
        console.error("updateChallengeIntroVideoStatus Error", error);
    }
}

export interface MediaConvertJobStateChangeEvent {
    version: string;
    id: string;
    account: string;
    time: string;
    region: string;
    resources: string[];
    detail: {
        timestamp: number;
        accountId: string;
        queue: string;
        jobId: string;
        status: "COMPLETE" | "ERROR" | "PROGRESSING" | string;
        userMetadata: {
            [key: string]: string;
        };
        outputGroupDetails: Array<{
            type: string;
            outputDetails: Array<{
                outputFilePaths: string[];
                durationInMs: number;
                videoDetails: {
                    widthInPx: number;
                    heightInPx: number;
                    averageBitrate: number;
                };
            }>;
            playlistFilePaths: string[];
        }>;
        paddingInserted?: number;
        blackVideoDetected?: number;
    };
}

