
import { DetectModerationLabelsCommand, GetContentModerationCommand, RekognitionClient, StartContentModerationCommand } from "@aws-sdk/client-rekognition";

interface ModerationRule {
    name: string;
    minConfidence: number;
    strict: boolean;
}
const rekognition = new RekognitionClient({ region: process.env.AWS_REGION! });
export async function moderateContent(bucket: string, key: string, rules: ModerationRule[], type: "image" | "video"): Promise<{ approved: boolean; requiresReview: boolean; videoFormateStatus: string }> {
    console.info("moderateContent", bucket, key, rules, type);
    try {
        let videoFormateStatus = ""
        //ERROR: it's have limit of 10,000 px per image (Max image dimension: 10,000 pixels (width or height)) 
        // if it's higher then it will thow error
        let labels: AWS.Rekognition.ModerationLabel[] = [];
        if (type === "image") {
            // const result = await rekognition
            //     .detectModerationLabels({
            //         Image: {
            //             S3Object: { Bucket: bucket, Name: key },
            //         },
            //         MinConfidence: 70,
            //     })
            //     .promise();
            const result = await rekognition.send(new DetectModerationLabelsCommand({
                Image: {
                    S3Object: { Bucket: bucket, Name: key },
                },
                MinConfidence: 70
            }));
            labels = result.ModerationLabels || [];
        } else {
            // const startResp = await rekognition
            //     .startContentModeration({
            //         Video: {
            //             S3Object: { Bucket: bucket, Name: key },
            //         },
            //         MinConfidence: 70,
            //     })
            //     .promise();
            const startResp = await rekognition.send(new StartContentModerationCommand({
                Video: {
                    S3Object: { Bucket: bucket, Name: key },
                },
                MinConfidence: 70,
            }));
            if (!startResp.JobId) {
                throw new Error("Failed to start Rekognition video job");
            }

            let status = "IN_PROGRESS";
            let result: AWS.Rekognition.GetContentModerationResponse | undefined;

            while (status === "IN_PROGRESS") {
                await new Promise(resolve => setTimeout(resolve, 1000));
                // result = await rekognition
                //     .getContentModeration({ JobId: startResp.JobId })
                //     .promise();
                result = await rekognition.send(new GetContentModerationCommand({
                    JobId: startResp.JobId,
                }));
                // console.info("result while", JSON.stringify(result, null, 2));
                status = result.JobStatus || "FAILED";
            }

            if (status !== "SUCCEEDED" || !result) {
                videoFormateStatus = "failed";
                throw new Error(`Rekognition job failed: ${status}`);
            }

            labels =
                result.ModerationLabels?.map((item) => item.ModerationLabel!) || [];
        }

        const foundLabels = labels.filter((label) => {
            const rule = rules.find((r) => r.name === label.Name);
            return rule && (label.Confidence || 0) >= rule.minConfidence;
        });

        const isStrictViolation = foundLabels.some((label) => {
            const rule = rules.find((r) => r.name === label.Name);
            return rule?.strict;
        });

        const requiresReview = foundLabels.length > 0 && !isStrictViolation;
        const approved = !isStrictViolation && !requiresReview;

        console.info("ModerateContent result : ", JSON.stringify({ approved, requiresReview, labels, key }, null, 2));
        return { approved, requiresReview, videoFormateStatus };
    } catch (e) {
        console.error("ModerateContent Error : ", e);
        // if the moderation not work then just let image upload
        return {
            approved:true,
            requiresReview:true,
            videoFormateStatus: "failed"
        };
    }
}
