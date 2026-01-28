import { moderateContent } from "../helper/imageRekognition";
// import { Challenges, Courses, ModuleSections } from "../../models";
import { Challenges } from "../../db/models/Challenges";
import { Courses } from "../../db/models/Courses";
import { ModuleSections } from "../../db/models/ModuleSections";
import { STATUS } from "../comman/constance";
import { imageCompressor } from "../courses/imageProcessor";
import { CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { CreateJobCommand, MediaConvertClient } from "@aws-sdk/client-mediaconvert"
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";
// import { DescribeEndpointsCommand } from "@aws-sdk/client-dynamodb";
const moderationRules = [
    {
        name: 'Explicit Nudity',
        minConfidence: 80,
        strict: true // Always block
    },
];
const s3 = new S3Client({ region: process.env.AWS_REGION! });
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
            // const endpointDiscoveryClient = new AWS.MediaConvert({
            //     region: process.env.AWS_REGION!,
            // });
            // const { Endpoints } = await endpointDiscoveryClient
            //     .describeEndpoints()
            //     .promise();
            const endpointDiscoveryClient = new MediaConvertClient({
                region: process.env.AWS_REGION!,
            });
            console.info("endpointDiscoveryClient", endpointDiscoveryClient);
            // const { Endpoints } = await endpointDiscoveryClient.send(
            //     new DescribeEndpointsCommand({
            //     })
            // );
            //
            // const endpoint = Endpoints?.[0]?.Url;
            // console.log("endpoint", endpoint, Endpoints);
            // if (!endpoint) {
            //     throw new Error("No MediaConvert endpoint found");
            // }

            const mediaconvert = new MediaConvertClient({
                region: process.env.AWS_REGION!,
                // endpoint,
            });
            console.info("mediaconvert", mediaconvert);
            if (["mp4", "mov", "avi", "mkv"].includes(inputKey.split(".")[1])) {
                const { approved, requiresReview } = await moderateContent(inputBucket, inputKey, moderationRules, "video");
                console.info("Moderation result Video: ", JSON.stringify({ approved, requiresReview }, null, 2));
                if (approved) {
                    console.info(`Started MediaConvert job`, JSON.stringify(event), JSON.stringify(record), inputBucket, inputKey, streamingBucket);
                    // await mediaconvert
                    //     .createJob({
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
                                                        Bitrate: 150000, // ~150 kbps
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
                    }))
                    // .promise();

                    console.info(
                        `game video MediaConvert job created for ${inputKey} in bucket ${inputBucket}, outputting to ${streamingBucket}`
                    );
                    return;
                } else {
                    // const s3 = new AWS.S3();
                    // await s3.deleteObject({
                    //     Bucket: inputBucket,
                    //     Key: inputKey
                    // }).promise();
                    await s3.send(new DeleteObjectCommand({
                        Bucket: inputBucket,
                        Key: inputKey
                    }));
                    console.info("game video deleted from bucket", inputBucket, inputKey);
                    if (inputKey?.includes("intro-course")) {
                        const course = await Courses.update(
                            {
                                internal_process_status: STATUS.rejected.value,
                                video_url: null,
                                deep_link: JSON.stringify({ updated: true })
                            },
                            { where: { video_url: inputKey } });
                        console.info("game image deleted from bucket", inputBucket, inputKey, course);
                    } else if (inputKey?.includes("challenge-intro")) {
                        const challenge = await Challenges.update(
                            {
                                internal_status: STATUS.rejected.value,
                                video_url: null,
                            },
                            { where: { video_url: inputKey } });
                        console.info("challenge image deleted from bucket", inputBucket, inputKey, challenge);
                    } else {
                        const moduleSection = await ModuleSections.update(
                            {
                                internal_process_status: STATUS.rejected.value,
                                source: null,
                                thumbnail: null,
                            },
                            { where: { source: inputKey } });
                        console.info("game image deleted from bucket", inputBucket, inputKey, moduleSection);
                    }
                    return;
                }
            } else if (["png", "jpg", "jpeg", "webp", 'gif', 'svg', 'bmp'].includes(inputKey.split(".")[1])) {
                //NOTE: it will give error if image is more than 10000 pixels
                //ModerateContent Error :  ImageTooLargeException: Input image dimensions 10009 x 5630 exceed maximum dimension size of 10000 pixels
                //
                //
                // const s3 = new AWS.S3();
                // const imageObject = await s3.getObject({ Bucket: inputBucket, Key: inputKey }).promise();
                const { approved, requiresReview } = await moderateContent(inputBucket, inputKey, moderationRules, "image");
                const imageObject = await s3.send(new GetObjectCommand({ Bucket: inputBucket, Key: inputKey }));
                const resizedImage = await imageCompressor(imageObject, inputKey.split(".")[1]);
                console.info("Moderation result Image: ", JSON.stringify({ approved, requiresReview }, null, 2));
                if (approved && !!resizedImage) {
                    // await s3.putObject({
                    //     Bucket: streamingBucket,
                    //     Key: `${inputKey}`,
                    //     Body: resizedImage,
                    //     ContentType: `image/${inputKey.split(".")[1]}`,
                    // }).promise()
                    await s3.send(new PutObjectCommand({
                        Bucket: streamingBucket,
                        Key: `${inputKey}`,
                        Body: resizedImage,
                        ContentType: `image/${inputKey.split(".")[1]}`,
                    }));
                    console.info("game image uploaded to streaming bucket", streamingBucket, inputKey);
                    const moduleSection = await ModuleSections.update(
                        {
                            internal_process_status: STATUS.complete.value,
                        },
                        { where: { source: inputKey } });
                    console.info("game image deleted from bucket", inputBucket, inputKey, moduleSection);
                    return;
                } else {
                    // const s3 = new AWS.S3();
                    // await s3.deleteObject({
                    //     Bucket: inputBucket,
                    //     Key: inputKey
                    // }).promise();
                    await s3.send(new DeleteObjectCommand({
                        Bucket: inputBucket,
                        Key: inputKey
                    }));
                    const moduleSection = await ModuleSections.update(
                        {
                            internal_process_status: STATUS.rejected.value,
                            source: null,
                            thumbnail: null,
                        },
                        { where: { source: inputKey } });
                    console.info("game image deleted from bucket", inputBucket, inputKey, moduleSection);
                    return;
                }

            } else {
                // const s3 = new AWS.S3();
                // await s3.copyObject({
                //     Bucket: streamingBucket,
                //     Key: `${inputKey}`,
                //     CopySource: `${inputBucket}/${inputKey}`,
                // }).promise();
                await s3.send(new CopyObjectCommand({
                    Bucket: streamingBucket,
                    Key: `${inputKey}`,
                    CopySource: `${inputBucket}/${inputKey}`,
                }));
                await ModuleSections.update(
                    {
                        internal_process_status: STATUS.complete.value,
                    },
                    { where: { source: inputKey } });
                return;
            }
        } catch (error) {
            console.error("game video Error in handler:", error);
            return;
        }
    }
};
