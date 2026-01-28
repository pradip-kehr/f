import { moderateContent } from "../helper/imageRekognition";
import { imageCompressor } from "../courses/imageProcessor";
import { createMp4ToMp4Job } from "./mediaConvertTomp4";
// import { ReferralEvidence } from "../../models";
import { ReferralEvidence } from "../../db/models/ReferralEvidence";
import { CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { MediaConvertClient, CreateJobCommand } from "@aws-sdk/client-mediaconvert";
import { STATUS } from "../comman/constance";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";
const s3 = new S3Client({ region: process.env.AWS_REGION! });
export const moderationRules = [
    {
        name: 'Explicit Nudity',
        minConfidence: 80,
        strict: true
    },
];

export const handler: any = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    for (const recordData of event.Records) {
        try {
            const record = recordData?.s3;
            const inputBucket = record.bucket.name;
            const inputKey = decodeURIComponent(record.object.key.replace(/\+/g, " "));
            const streamingBucket = process.env.FISLL_STREAMING_BUCKET!;
            const role = process.env.MEDIA_CONVERT_ROLE_ARN!;

            const mediaconvert = new MediaConvertClient({
                region: process.env.AWS_REGION!,
            });
            console.info("MediaConvert endpoint: ", inputBucket, inputKey);

            //check nudity video content
            if (["mp4", "mov", "avi", "mkv", 'hevc'].includes(inputKey.split(".")[1])) {
                const { approved, requiresReview, videoFormateStatus } = await moderateContent(inputBucket, inputKey, moderationRules, "video");
                console.info("Moderation result Video: ", JSON.stringify({ approved, requiresReview, videoFormateStatus }, null, 2));
                console.info(`Started MediaConvert job`, JSON.stringify(event), JSON.stringify(record), inputBucket, inputKey, streamingBucket);
                if (approved) {
                    await mediaconvert.send(new CreateJobCommand({
                            Role: role,
                            Settings: {
                                OutputGroups: [
                                    {
                                        OutputGroupSettings: {
                                            Type: "HLS_GROUP_SETTINGS",
                                            HlsGroupSettings: {
                                                Destination: `s3://${streamingBucket}/${inputKey.split(".")[0]}/`,
                                                SegmentLength: 3,
                                                MinSegmentLength: 0,
                                            },
                                        },
                                        Outputs: [
                                            {
                                                NameModifier: "_360p",
                                                ContainerSettings: {
                                                    Container: "M3U8",
                                                },
                                                VideoDescription: {
                                                    Width: 640,
                                                    Height: 360,
                                                    CodecSettings: {
                                                        Codec: "H_264",
                                                        H264Settings: {
                                                            Bitrate: 450000, // ~450 kbps
                                                            RateControlMode: "CBR",
                                                        },
                                                    },
                                                },
                                                AudioDescriptions: [
                                                    {
                                                        AudioSourceName: "Audio Selector 1",
                                                        CodecSettings: {
                                                            Codec: "AAC",
                                                            AacSettings: {
                                                                Bitrate: 64000,
                                                                CodingMode: "CODING_MODE_2_0",
                                                                SampleRate: 48000,
                                                            },
                                                        },
                                                    },
                                                ],
                                            },
                                            {
                                                NameModifier: "_144p",
                                                ContainerSettings: {
                                                    Container: "M3U8",
                                                },
                                                VideoDescription: {
                                                    Width: 256,
                                                    Height: 144,
                                                    CodecSettings: {
                                                        Codec: "H_264",
                                                        H264Settings: {
                                                            Bitrate: 150000,
                                                            RateControlMode: "CBR",
                                                        },
                                                    },
                                                },
                                                AudioDescriptions: [
                                                    {
                                                        AudioSourceName: "Audio Selector 1",
                                                        CodecSettings: {
                                                            Codec: "AAC",
                                                            AacSettings: {
                                                                Bitrate: 64000,
                                                                CodingMode: "CODING_MODE_2_0",
                                                                SampleRate: 48000,
                                                            },
                                                        },
                                                    },
                                                ],
                                            },

                                        ],
                                    },
                                    {
                                        OutputGroupSettings: {
                                            Type: "FILE_GROUP_SETTINGS",
                                            FileGroupSettings: {
                                                Destination: `s3://${streamingBucket}/${inputKey.split(".")[0]}/`
                                            }
                                        },
                                        Outputs: [
                                            {
                                                // NameModifier: "thumbnail",
                                                ContainerSettings: { Container: "RAW" },
                                                VideoDescription: {
                                                    CodecSettings: {
                                                        Codec: "FRAME_CAPTURE",
                                                        FrameCaptureSettings: {
                                                            FramerateNumerator: 1,
                                                            FramerateDenominator: 5,
                                                            MaxCaptures: 1,
                                                            Quality: 80
                                                        }
                                                    }
                                                }
                                            }
                                        ]
                                    }
                                ],
                                Inputs: [
                                    {
                                        FileInput: `s3://${inputBucket}/${inputKey}`,
                                        AudioSelectors: {
                                            "Audio Selector 1": {
                                                DefaultSelection: "DEFAULT",
                                            },
                                        },
                                    },
                                ],
                            },
                            UserMetadata: {
                                file_name: inputKey, // custom metadata, passed to EventBridge                        
                            },
                            StatusUpdateInterval: "SECONDS_60",
                        }));

                    console.info(
                        `game task video MediaConvert job created for ${inputKey} in bucket ${inputBucket}, outputting to ${streamingBucket}`
                    );
                    return;
                } else {
                    if (videoFormateStatus == "failed" && !inputKey.includes(".mp4") && !inputKey.includes("convert_count_one")) {
                        const inputS3 = `s3://${inputBucket}/${inputKey}`;
                        const outputS3 = `s3://${inputBucket}/${inputKey.split(".")[0]}_convert_count_one`;
                        const mp4_convert = await createMp4ToMp4Job(inputS3, outputS3, undefined, role)
                        const reelUpdateUrl = await ReferralEvidence.update({
                            source: `${inputKey.split(".")[0]}_convert_count_one.mp4`,
                        }, {
                            where: {
                                source: inputKey,
                            },
                        });
                        console.info("mp4_convert", reelUpdateUrl, mp4_convert);
                    } else {
                        const deleteReferralEvidencePro = await s3.send(new DeleteObjectCommand({
                            Bucket: inputBucket,
                            Key: inputKey
                        }));
                        const updateReferralEvidencePro = ReferralEvidence.update({
                            status: STATUS.rejected.value,
                        }, {
                            where: {
                                source: inputKey,
                            },
                        });
                        await Promise.all([deleteReferralEvidencePro, updateReferralEvidencePro]);
                        console.info("game referral evidence task video deleted from bucket", inputBucket, inputKey);
                    }
                    return;
                }
            } else if (["png", "jpg", "jpeg"].includes(inputKey.split(".")[1])) {
                const { approved, requiresReview } = await moderateContent(inputBucket, inputKey, moderationRules, "image");
                const imageObject = await s3.send(new GetObjectCommand({ Bucket: inputBucket, Key: inputKey }));
                console.info("imageObject ==> ", imageObject);
                const resizedImage = await imageCompressor(imageObject, inputKey.split(".")[1]);
                if (approved && resizedImage) {
                    console.info("resizedImage", resizedImage);
                    const putImagePro = s3.send(new PutObjectCommand({
                        Bucket: streamingBucket,
                        Key: `${inputKey}`,
                        Body: resizedImage,
                        ContentType: `image/${inputKey.split(".")[1]}`,
                    }))
                    const updateReferralEvidencePro = ReferralEvidence.update({
                        status: STATUS.uploaded.value,
                    }, {
                        where: { source: inputKey, },
                    });
                    await Promise.all([putImagePro, updateReferralEvidencePro]);
                } else {
                    const deleteReferralEvidencePro = s3.send(new DeleteObjectCommand({
                        Bucket: inputBucket,
                        Key: inputKey
                    }));
                    const updateReferralEvidencePro = ReferralEvidence.update({
                        status: STATUS.rejected.value,
                    }, {
                        where: {
                            source: inputKey,
                        },
                    });
                    await Promise.all([deleteReferralEvidencePro, updateReferralEvidencePro]);
                    console.info("game task image deleted from bucket", inputBucket, inputKey);
                }
                console.info("Moderation result Image: ", JSON.stringify({ approved, requiresReview }, null, 2));
                // start image converting after rekognition complete
                console.info(`Started MediaConvert job`, JSON.stringify(event), JSON.stringify(record), inputBucket, inputKey, streamingBucket);
                return;
            } else {
                const copyReferralEvidencePro = s3.send(new CopyObjectCommand({
                    Bucket: streamingBucket,
                    Key: `${inputKey}`,
                    CopySource: `${inputBucket}/${inputKey}`,
                }));
                const updateReferralEvidencePro = ReferralEvidence.update({
                    status: STATUS.uploaded.value,
                }, {
                    where: {
                        source: inputKey,
                    },
                });
                await Promise.all([copyReferralEvidencePro, updateReferralEvidencePro]);
                return;
            }
        } catch (error) {
            console.error("game task video Error in handler:", error);
            return;
        }
    }
};
