import { createMp4ToMp4Job } from "../starterprograms/mediaConvertTomp4";
// import { Reels } from "../../models";
import { Reels } from "../../db/models/Reels";
import { STATUS } from "../comman/constance";
import { moderateContent } from "../helper/imageRekognition";
import { createThumbnailJob } from "./createThumbnailFromVideo";
import { MediaConvertClient, CreateJobCommand } from "@aws-sdk/client-mediaconvert";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";
const moderationRules = [
    {
        name: 'Explicit Nudity',
        minConfidence: 80,
        strict: true // Always block
    },
];

export const handler: any = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    try {
        const record = event.Records[0].s3;
        const inputBucket = record.bucket.name;
        const inputKey = decodeURIComponent(record.object.key.replace(/\+/g, " "));
        const streamingBucket = process.env.FISLL_STREAMING_BUCKET!;
        const role = process.env.MEDIA_CONVERT_ROLE_ARN!;
        const mediaconvert = new MediaConvertClient({
            region: process.env.AWS_REGION!,
        });

        console.info(`Started MediaConvert job`, JSON.stringify(event), JSON.stringify(record), inputBucket, inputKey, streamingBucket);
        await createThumbnailJob({
            mediaConvert: mediaconvert,
            inputBucket,
            inputKey,
            outputBucket: streamingBucket,
            outputKey: inputKey.split(".")?.[0],
            role
        });
        const { approved, requiresReview, videoFormateStatus } = await moderateContent(inputBucket, inputKey, moderationRules, "video");
        if (approved) {
            const outputkey = inputKey.split(".")?.[0];
            await mediaconvert.send(new CreateJobCommand({
                    Role: role,
                    Settings: {
                        OutputGroups: [
                            {
                                OutputGroupSettings: {
                                    Type: "HLS_GROUP_SETTINGS",
                                    HlsGroupSettings: {
                                        Destination: `s3://${streamingBucket}/${outputkey}/`,
                                        SegmentLength: 3,
                                        MinSegmentLength: 0,
                                    },
                                },
                                Outputs: [
                                    {
                                        NameModifier: "_480x854",
                                        ContainerSettings: {
                                            Container: "M3U8",
                                        },

                                        VideoDescription: {
                                            Width: 480,
                                            Height: 854,
                                            // ScalingBehavior: 'STRETCH_TO_OUTPUT',
                                            // VideoPreprocessors: {
                                            //     Pad: {
                                            //         PadVideo: true,
                                            //         BlackPadValue: 0,
                                            //     },
                                            // },
                                            CodecSettings: {
                                                Codec: "H_264",
                                                H264Settings: {
                                                    Bitrate: 600000,
                                                    RateControlMode: "CBR",
                                                },
                                            },
                                        },
                                        AudioDescriptions: [
                                            {
                                                AudioSourceName: 'Audio Selector 1',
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
                                        NameModifier: "_360x640",
                                        ContainerSettings: {
                                            Container: "M3U8",
                                        },
                                        VideoDescription: {
                                            Width: 360,
                                            Height: 640,
                                            // ScalingBehavior: 'STRETCH_TO_OUTPUT',
                                            CodecSettings: {
                                                Codec: "H_264",
                                                H264Settings: {
                                                    Bitrate: 450000, // You can adjust this based on your quality/size trade-off
                                                    RateControlMode: "CBR",
                                                },
                                            },
                                        },
                                        AudioDescriptions: [
                                            {
                                                AudioSourceName: 'Audio Selector 1',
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
                                        NameModifier: "_240x426",
                                        ContainerSettings: {
                                            Container: "M3U8",
                                        },
                                        VideoDescription: {
                                            Width: 240,
                                            Height: 426,
                                            // ScalingBehavior: 'STRETCH_TO_OUTPUT',
                                            CodecSettings: {
                                                Codec: "H_264",
                                                H264Settings: {
                                                    Bitrate: 250000, // You can adjust this based on your quality/size trade-off
                                                    RateControlMode: "CBR",
                                                },
                                            },
                                        },
                                        AudioDescriptions: [
                                            {
                                                AudioSourceName: 'Audio Selector 1',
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
                            // {
                            //     OutputGroupSettings: {
                            //         Type: "FILE_GROUP_SETTINGS",
                            //         FileGroupSettings: {
                            //             // Destination: `s3://${streamingBucket}/${inputKey.split(".")[0]}/`
                            //             Destination: `s3://${streamingBucket}/${outputkey}/`,
                            //         }
                            //     },
                            //     Outputs: [
                            //         {
                            //             // NameModifier: "thumbnail",
                            //             ContainerSettings: { Container: "RAW" },
                            //             VideoDescription: {
                            //                 CodecSettings: {
                            //                     Codec: "FRAME_CAPTURE",
                            //                     FrameCaptureSettings: {
                            //                         FramerateNumerator: 1,
                            //                         FramerateDenominator: 5,
                            //                         MaxCaptures: 1,
                            //                         Quality: 80
                            //                     }
                            //                 }
                            //             }
                            //         }
                            //     ]
                            // }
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
                        file_name: inputKey,
                    },
                    StatusUpdateInterval: "SECONDS_60",
                }));
        } else {
            if (videoFormateStatus == "failed" && !inputKey.includes(".mp4") && !inputKey.includes("convert_count_one")) {
                const inputS3 = `s3://${inputBucket}/${inputKey}`;
                const outputS3 = `s3://${inputBucket}/${inputKey.split(".")[0]}_convert_count_one`;
                const mp4_convert = await createMp4ToMp4Job(inputS3, outputS3, undefined, role)
                const reelUpdateUrl = await Reels.update({
                    videoUrl: `${inputKey.split(".")[0]}_convert_count_one.mp4`,
                }, {
                    where: {
                        videoUrl: inputKey,
                    },
                });
            } else {
                const s3 = new S3Client({ region: process.env.AWS_REGION! });
                await s3.send(new DeleteObjectCommand({
                    Bucket: inputBucket,
                    Key: inputKey
                }));
                await Reels.update({
                    status: STATUS.rejected.value,
                }, {
                    where: {
                        videoUrl: inputKey,
                    },
                });
            }
        }
        return;
    } catch (error) {
        console.error(" Error in handler:", error);
        return;
    }
};

// await mediaconvert
//             .createJob({
//                 Role: role,
//                 Settings: {
//                     OutputGroups: [
//                         {
//                             OutputGroupSettings: {
//                                 Type: "HLS_GROUP_SETTINGS",
//                                 HlsGroupSettings: {
//                                     Destination: `s3://${streamingBucket}/${inputKey.split(".")[0]}/`,
//                                     SegmentLength: 3,
//                                     MinSegmentLength: 0,
//                                 },
//                             },
//                             Outputs: [
//                                 // {
//                                 //     NameModifier: "_1080x1920",
//                                 //     ContainerSettings: {
//                                 //         Container: "M3U8",
//                                 //     },
//                                 //     VideoDescription: {
//                                 //         Width: 1080,
//                                 //         Height: 1920,
//                                 //         CodecSettings: {
//                                 //             Codec: "H_264",
//                                 //             H264Settings: {
//                                 //                 Bitrate: 3500000,
//                                 //                 RateControlMode: "CBR",
//                                 //             },
//                                 //         },
//                                 //     },
//                                 //     AudioDescriptions: [
//                                 //         {
//                                 //             AudioSourceName: 'Audio Selector 1',
//                                 //             CodecSettings: {
//                                 //                 Codec: "AAC",
//                                 //                 AacSettings: {
//                                 //                     Bitrate: 128000,
//                                 //                     CodingMode: "CODING_MODE_2_0",
//                                 //                     SampleRate: 48000,
//                                 //                 },
//                                 //             },
//                                 //         },
//                                 //     ],
//                                 // },
//                                 // {
//                                 //     NameModifier: "_720x1280",
//                                 //     ContainerSettings: {
//                                 //         Container: "M3U8",
//                                 //     },
//                                 //     VideoDescription: {
//                                 //         Width: 720,
//                                 //         Height: 1280,
//                                 //         ScalingBehavior: 'STRETCH_TO_OUTPUT',
//                                 //         CodecSettings: {
//                                 //             Codec: "H_264",
//                                 //             H264Settings: {
//                                 //                 Bitrate: 1500000,
//                                 //                 RateControlMode: "CBR",
//                                 //             },
//                                 //         },
//                                 //     },
//                                 //     AudioDescriptions: [
//                                 //         {
//                                 //             AudioSourceName: 'Audio Selector 1',
//                                 //             CodecSettings: {
//                                 //                 Codec: "AAC",
//                                 //                 AacSettings: {
//                                 //                     Bitrate: 96000,
//                                 //                     CodingMode: "CODING_MODE_2_0",
//                                 //                     SampleRate: 48000,
//                                 //                 },
//                                 //             },
//                                 //         },
//                                 //     ],
//                                 // },
//                                 {
//                                     NameModifier: "_480x854",
//                                     ContainerSettings: {
//                                         Container: "M3U8",
//                                     },
//
//                                     VideoDescription: {
//                                         Width: 480,
//                                         Height: 854,
//                                         ScalingBehavior: 'STRETCH_TO_OUTPUT',
//                                         // VideoPreprocessors: {
//                                         //     Pad: {
//                                         //         PadVideo: true,
//                                         //         BlackPadValue: 0,
//                                         //     },
//                                         // },
//                                         CodecSettings: {
//                                             Codec: "H_264",
//                                             H264Settings: {
//                                                 Bitrate: 600000,
//                                                 RateControlMode: "CBR",
//                                             },
//                                         },
//                                     },
//                                     AudioDescriptions: [
//                                         {
//                                             AudioSourceName: 'Audio Selector 1',
//                                             CodecSettings: {
//                                                 Codec: "AAC",
//                                                 AacSettings: {
//                                                     Bitrate: 64000,
//                                                     CodingMode: "CODING_MODE_2_0",
//                                                     SampleRate: 48000,
//                                                 },
//                                             },
//                                         },
//                                     ],
//                                 },
//                                 {
//                                     NameModifier: "_360x640",
//                                     ContainerSettings: {
//                                         Container: "M3U8",
//                                     },
//                                     VideoDescription: {
//                                         Width: 360,
//                                         Height: 640,
//                                         ScalingBehavior: 'STRETCH_TO_OUTPUT',
//                                         CodecSettings: {
//                                             Codec: "H_264",
//                                             H264Settings: {
//                                                 Bitrate: 450000, // You can adjust this based on your quality/size trade-off
//                                                 RateControlMode: "CBR",
//                                             },
//                                         },
//                                     },
//                                     AudioDescriptions: [
//                                         {
//                                             AudioSourceName: 'Audio Selector 1',
//                                             CodecSettings: {
//                                                 Codec: "AAC",
//                                                 AacSettings: {
//                                                     Bitrate: 64000,
//                                                     CodingMode: "CODING_MODE_2_0",
//                                                     SampleRate: 48000,
//                                                 },
//                                             },
//                                         },
//                                     ],
//                                 },
//                                 {
//                                     NameModifier: "_240x426",
//                                     ContainerSettings: {
//                                         Container: "M3U8",
//                                     },
//                                     VideoDescription: {
//                                         Width: 240,
//                                         Height: 426,
//                                         ScalingBehavior: 'STRETCH_TO_OUTPUT',
//                                         CodecSettings: {
//                                             Codec: "H_264",
//                                             H264Settings: {
//                                                 Bitrate: 250000, // You can adjust this based on your quality/size trade-off
//                                                 RateControlMode: "CBR",
//                                             },
//                                         },
//                                     },
//                                     AudioDescriptions: [
//                                         {
//                                             AudioSourceName: 'Audio Selector 1',
//                                             CodecSettings: {
//                                                 Codec: "AAC",
//                                                 AacSettings: {
//                                                     Bitrate: 64000,
//                                                     CodingMode: "CODING_MODE_2_0",
//                                                     SampleRate: 48000,
//                                                 },
//                                             },
//                                         },
//                                     ],
//                                 },
//
//                             ],
//                         },
//                     ],
//                     Inputs: [
//                         {
//                             FileInput: `s3://${inputBucket}/${inputKey}`,
//                             AudioSelectors: {
//                                 "Audio Selector 1": {
//                                     DefaultSelection: "DEFAULT",
//                                 },
//                             },
//                         },
//                     ],
//                 },
//                 UserMetadata: {
//                     file_name: inputKey, // custom metadata, passed to EventBridge
//                 },
//                 StatusUpdateInterval: "SECONDS_60",
//
//             })
//             .promise();
//
//
//
