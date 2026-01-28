import { moderateContent } from "../helper/imageRekognition";
import { STATUS } from "../comman/constance";
import { imageCompressor } from "../courses/imageProcessor";
import { getTask, updateCourseTask } from "./update-course-task";
import { createMp4ToMp4Job } from "./mediaConvertTomp4";
// import { CourseTasks } from "../../models";
import {CourseTasks} from "../../db/models/CourseTasks";
import { CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { MediaConvertClient, CreateJobCommand } from "@aws-sdk/client-mediaconvert";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";
const s3 = new S3Client({ region: process.env.AWS_REGION! });
export const moderationRules = [
    {
        name: 'Explicit Nudity',
        minConfidence: 80,
        strict: true // Always block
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
                // const courseTaskPrccess = await getTask({ inputKey });  
                // console.log("courseTaskPrccess", JSON.stringify(courseTaskPrccess, null, 2));                              
                const { approved, requiresReview, videoFormateStatus } = await moderateContent(inputBucket, inputKey, moderationRules, "video");
                console.info("Moderation result Video: ", JSON.stringify({ approved, requiresReview, videoFormateStatus }, null, 2));
                // start vido converting after rekognition complete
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
                                        VideoSelector:{
                                            Rotate:"AUTO",
                                        },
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
                    const courseTaskPrccess = await getTask({ inputKey });
                    console.info("courseTaskPrccess", courseTaskPrccess);
                    if (videoFormateStatus == "failed" && !courseTaskPrccess?.task_proccess_count) {
                        const fileName = inputKey.split('/').pop();
                        const update = await CourseTasks.update({
                            task_proccess_count: (courseTaskPrccess?.task_proccess_count || 0) + 1,
                            source: `${inputKey.split(".")[0]}/${fileName}`,
                        }, {
                            where: { source: inputKey }
                        });
                        const inputS3 = `s3://${inputBucket}/${inputKey}`;
                        const outputS3 = `s3://${inputBucket}/${inputKey.split(".")[0]}/`;
                        const a = await createMp4ToMp4Job(inputS3, outputS3, undefined, role)
                    } else {
                        await s3.send(new DeleteObjectCommand({
                            Bucket: inputBucket,
                            Key: inputKey
                        }));
                        console.info("game task video deleted from bucket", inputBucket, inputKey);
                        await updateCourseTask({ inputKey, valid_content_status: STATUS.rejected.value, comment: "Video content is not appropriate.", status: STATUS.rejected.value });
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
                    await s3.send(new PutObjectCommand({
                        Bucket: streamingBucket,
                        Key: `${inputKey}`,
                        Body: resizedImage,
                        ContentType: `image/${inputKey.split(".")[1]}`,
                    }))
                    await updateCourseTask({ inputKey, valid_content_status: STATUS.approved.value, comment: "" });
                } else {
                    await s3.send(new DeleteObjectCommand({
                        Bucket: inputBucket,
                        Key: inputKey
                    }));
                    await updateCourseTask({ inputKey, valid_content_status: STATUS.rejected.value, comment: "Image content is not appropriate.", status: STATUS.rejected.value });
                    console.info("game task image deleted from bucket", inputBucket, inputKey);
                }
                console.info("Moderation result Image: ", JSON.stringify({ approved, requiresReview }, null, 2));
                // start image converting after rekognition complete
                console.info(`Started MediaConvert job`, JSON.stringify(event), JSON.stringify(record), inputBucket, inputKey, streamingBucket);
                return;
            } else {
                //upload to streaming bucket direct                
                await s3.send(new CopyObjectCommand({
                    Bucket: streamingBucket,
                    Key: `${inputKey}`,
                    CopySource: `${inputBucket}/${inputKey}`,
                }));
                await updateCourseTask({ inputKey, valid_content_status: STATUS.approved.value, comment: "", });
                return;
            }
        } catch (error) {
            console.error("game task video Error in handler:", error);
            return;
        }
    }
};
// export const updateCourseTask = async ({ inputKey, valid_content_status, comment, status, exrtaField }: { inputKey: string, valid_content_status: string, comment: string, status?: string, exrtaField?: { [key: string]: any } }) => {
//     try {
//         console.log("updateCourseTask request", inputKey, valid_content_status, comment, exrtaField);
//         let section;
//         let courseTask;
//         let auto_approve_task = false;
//         courseTask = await CourseTasks.findOne({ where: { source: inputKey } });
//         if (courseTask) {
//             section = await ModuleSections.findOne({ where: { id: courseTask.section_id } });
//             console.log("updateCourseTask section", section);
//             auto_approve_task = !!section?.auto_approve_task;
//         }
//         const updatedCourseTask = await CourseTasks.update({
//             status: (auto_approve_task && valid_content_status === STATUS.approved.value) ? STATUS.approved.value : (status || STATUS.in_review.value),
//             auto_approved: auto_approve_task,
//             comment: auto_approve_task ? "This task is auto approved" : comment,
//             updatedAt: new Date(),
//             source: STATUS.rejected.value === valid_content_status ? null : inputKey,
//             ...(exrtaField || {})
//         }, {
//             where: { source: inputKey }
//         });
//         console.log("updatedCourseTask sucess", updatedCourseTask, inputKey);
//         if (section) {
//             const userSectionTask = await CourseTasks.count({
//                 where: {
//                     section_id: section.id,
//                     status: STATUS.approved.value,
//                     user_id: courseTask?.user_id
//                 },
//             });
//             console.log("userSectionTask approved section count", userSectionTask, inputKey);
//             if (section?.task_count && userSectionTask >= section?.task_count) {
//                 const sectionProgress = await updateSectionProgress({ section_id: section.id, user_id: courseTask?.user_id, progress: 100 });
//                 console.log("updateCourseTask sectionProgress", sectionProgress);
//             }
//         }
//         console.log("course task updated", inputKey, valid_content_status, comment);
//     } catch (error) {
//         console.error("course task Error in updateCourseTask:", error);
//         return;
//     }
// }
