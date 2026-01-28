
import { MediaConvertClient, CreateJobCommand } from "@aws-sdk/client-mediaconvert";

export const createThumbnailJob = async ({ mediaConvert, inputBucket, inputKey, outputBucket, outputKey, role, }: { mediaConvert: MediaConvertClient, inputBucket: string; inputKey: string; outputBucket: string; outputKey: string; role: string; }) => {
    console.info("createThumbnailJob start", inputBucket, inputKey, outputBucket, outputKey);
    try {
        const baseName = outputKey.split("/").pop();
        await mediaConvert.send(
            new CreateJobCommand({
                Role: role,
                Settings: {
                    OutputGroups: [
                        {
                            OutputGroupSettings: {
                                Type: "FILE_GROUP_SETTINGS",
                                FileGroupSettings: { Destination: `s3://${outputBucket}/${outputKey}/` }
                            },
                            Outputs: [
                                {
                                    // NameModifier: "_dummy",
                                    ContainerSettings: { Container: "MP4" },
                                    VideoDescription: {
                                        CodecSettings: { Codec: "H_264", H264Settings: { Bitrate: 100000, RateControlMode: "CBR" } },
                                    },
                                    AudioDescriptions: [],
                                },
                            ],
                        },
                        {
                            OutputGroupSettings: {
                                Type: "FILE_GROUP_SETTINGS",
                                FileGroupSettings: {
                                    Destination: `s3://${outputBucket}/${outputKey}/`,
                                },
                            },
                            Outputs: [
                                {
                                    // NameModifier: "_thumbnail",
                                    ContainerSettings: { Container: "RAW" },
                                    VideoDescription: {
                                        CodecSettings: {
                                            Codec: "FRAME_CAPTURE",
                                            FrameCaptureSettings: {
                                                FramerateNumerator: 1,
                                                FramerateDenominator: 5,
                                                MaxCaptures: 1,
                                                Quality: 80,
                                            },
                                        },
                                    },
                                },
                            ],
                        },
                    ],
                    Inputs: [
                        {
                            FileInput: `s3://${inputBucket}/${inputKey}`,
                            AudioSelectors: {
                                "Audio Selector 1": { DefaultSelection: "DEFAULT" },
                            },
                        },
                    ],
                },
                UserMetadata: {
                    type: "reel-thumbnail-generation",
                    output_file_path:`${outputKey}/${baseName}.0000000.jpg`,
                    file_name: inputKey
                },
                StatusUpdateInterval: "SECONDS_60",
            }));
        console.info("createThumbnailJob done", inputBucket, inputKey, outputBucket, outputKey);
    } catch (error) {
        console.error("createThumbnailJob error",  error);
    }

};
