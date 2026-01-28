import { moderateContent } from "../helper/imageRekognition";
// import { Forum, ForumReply } from "../../models";
import { Forum } from "../../db/models/Forum";
import { ForumReply } from "../../db/models/ForumReplies";
import { CopyObjectCommand, DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
const s3 = new S3Client({ region: process.env.AWS_REGION! });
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
    for (const recordData of event.Records) {
        try {
            const record = recordData?.s3;
            const inputBucket = record.bucket.name;
            const inputKey = decodeURIComponent(record.object.key.replace(/\+/g, " "));
            const streamingBucket = process.env.FISLL_STREAMING_BUCKET!;

            // const endpointDiscoveryClient = new AWS.MediaConvert({
            //     region: process.env.AWS_REGION!,
            // });
            // const { Endpoints } = await endpointDiscoveryClient.describeEndpoints().promise();            
            console.info("MediaConvert endpoint: ", inputBucket, inputKey);

            //check nudity video content
            if (["mp4", "mov", "avi", "mkv"].includes(inputKey.split(".")[1])) {
                const { approved, requiresReview } = await moderateContent(inputBucket, inputKey, moderationRules, "video");
                console.info("Moderation result Video: ", JSON.stringify({ approved, requiresReview }, null, 2));
                if (approved) {
                    console.info(
                        `game task video MediaConvert job created for ${inputKey} in bucket ${inputBucket}, outputting to ${streamingBucket}`
                    );
                    return;
                } else {                    
                    await s3.send(new DeleteObjectCommand({
                        Bucket: inputBucket,
                        Key: inputKey
                    }));
                    return;
                }
            } else if (["png", "jpg", "jpeg"].includes(inputKey.split(".")[1])) {
                const { approved, requiresReview } = await moderateContent(inputBucket, inputKey, moderationRules, "image");            
                if (approved) {
                    await s3.send(new CopyObjectCommand({
                        Bucket: streamingBucket,
                        Key: `${inputKey}`,
                        CopySource: `${inputBucket}/${inputKey}`,
                    }));
                } else {
                    // const update = await updateDatabase(inputKey);
                    // console.log("update image ", update);
                    await s3.send(new DeleteObjectCommand({
                        Bucket: inputBucket,
                        Key: inputKey
                    }));
                }
                console.info("Moderation result Image: ", JSON.stringify({ approved, requiresReview }, null, 2));
                return;
            } else {
                
                await s3.send(new CopyObjectCommand({
                    Bucket: streamingBucket,
                    Key: `${inputKey}`,
                    CopySource: `${inputBucket}/${inputKey}`,
                }));
                console.info("game task video uploaded to streaming bucket", streamingBucket, inputKey);
                return;
            }
        } catch (error) {
            console.error("game task video Error in handler:", error);
            return;
        }
    }
};

const updateDatabase = async (key: string) => {
    if (key?.includes("forum-reply")) {
        const update = await ForumReply.update({
            source: null,
        }, {
            where: {
                source: key
            }
        });
        return update;
    } else {
        const update = await Forum.update({
            source: null,
        }, {
            where: {
                source: key
            }            
        });
        return update;
    }
}
