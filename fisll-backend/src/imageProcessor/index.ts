import path from "path";
// import { Users } from "../../models";
import { Users } from "../../db/models/Users";
import sharp from "sharp";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { DetectModerationLabelsCommand, RekognitionClient } from "@aws-sdk/client-rekognition";
import { Readable } from "stream";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";

// const s3 = new AWS.S3();
// const rekognition = new AWS.Rekognition();
const rekognition = new RekognitionClient({ region: process.env.AWS_REGION! });
const s3 = new S3Client({ region: process.env.AWS_REGION! });

const moderationRules = [
    {
        name: 'Explicit Nudity',
        minConfidence: 80,
        strict: true // Always block
    },
];
const sizes = [
    { name: '200', width: 200 },
];

function removeAfterLastUnderscore(input: string) {
    const lastUnderscoreIndex = input.lastIndexOf('_');
    if (lastUnderscoreIndex === -1) return input; // no underscore found
    return input.substring(0, lastUnderscoreIndex);
}

export const handler: any = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    try {
        // Get the uploaded file from S3
        const bucket = event.Records[0].s3.bucket.name;
        const key = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));
        const ext = path.extname(key);

        // const username = key.split('/').pop()?.split('.').shift();
        const filepathe: any = key?.replace("profile-images/", "").replace(ext, "");

        const username = removeAfterLastUnderscore(filepathe);
        console.info("username image_proccess++++++++", username);
        const user = await Users.update({ image_proccess: "inprogress" }, { where: { username: username } });
        console.info("user image_proccess++++++++", user);
        console.info("Image process key ", key);
        try {
            // const imageObject = await s3.getObject({ Bucket: bucket, Key: key }).promise();
            const imageObject = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
            console.info("imageObject ==> ", imageObject);
            // Analyze with Rekognition
            // const params = { Image: { Bytes: imageObject.Body }, MinConfidence: 70 };
            // const response = await rekognition.detectModerationLabels(params).promise();
            let imageBuffer: any;
            if (imageObject.Body instanceof Readable) {
                const chunks: any[] = [];
                for await (const chunk of imageObject.Body) {
                    chunks.push(chunk);
                }
                imageBuffer = Buffer.concat(chunks);
            } else if (imageObject.Body instanceof Uint8Array) {
                imageBuffer = Buffer.from(imageObject.Body);
            } else {
                throw new Error("Unsupported Body type from S3 getObject");
            }
            console.info("image buffer", imageBuffer)
            const response = await rekognition.send(new DetectModerationLabelsCommand({
                Image: {
                    Bytes: imageBuffer
                },
                MinConfidence: 70
            }));
            console.info("Rekognition response: ", JSON.stringify(response, null, 2));
            // Check for inappropriate content
            const foundLabels = response?.ModerationLabels?.filter((label: any) => {
                const rule = moderationRules.find(r => r.name === label.Name);
                return rule && label.Confidence >= rule.minConfidence;
            });

            const isStrictViolation = foundLabels?.some((label: any) => {
                const rule = moderationRules.find(r => r.name === label.Name);
                return rule?.strict;
            });

            const requiresReview = (foundLabels?.length || 0) > 0 && !isStrictViolation;
            console.info("username image_proccess++++++++3333", username);
            if (isStrictViolation || requiresReview) {
                console.info('Image not approved');
                await Users.update({ image_proccess: "failed" }, { where: { username: username } });
                // Parameters for S3 delete
                // Delete the file
                // await s3.deleteObject({
                //     Bucket: bucket, Key: key
                // }).promise();
                await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
                console.info(`Successfully deleted ${key} from ${bucket}`);
                console.info("imageObject ==> ", JSON.stringify(imageObject));

            } else {
                console.info('Image approved, resizing...');
                // const imageBuffer = imageObject.Body as Buffer
                await Promise.all(
                    sizes.map(async (size) => {
                        const format = ext.replace('.', '').toLowerCase() as keyof sharp.FormatEnum;
                        const resizedImage = await sharp(imageBuffer)
                            .resize(size.width)
                            .toFormat(format)
                            .toBuffer()

                        const newKey = key.replace(ext, `_${size.name}${ext}`)
                        console.info(ext, newKey, format, "converted key");

                        // await s3.putObject({
                        //     Bucket: bucket,
                        //     Key: `resolution-${newKey}`,
                        //     Body: resizedImage,
                        //     ContentType: `image/${ext}`,
                        // }).promise()
                        await s3.send(new PutObjectCommand({
                            Bucket: bucket,
                            Key: `resolution-${newKey}`,
                            Body: resizedImage,
                            ContentType: `image/${ext}`,
                        }));

                    })
                )
                console.info("username image_proccess++++++++1111", username);
                await Users.update({ image_proccess: "success" }, { where: { username: username } });
                console.info('Image resized and uploaded successfully');
            }
        } catch (error) {
            console.info("username image_proccess++++++++2222", username);
            await Users.update({ image_proccess: "failed" }, { where: { username: username } });
            console.error('image processing Error:', error);
            throw error;
        }
    } catch (error) {
        console.error('image processing Error:', error);
        throw error;
    } finally {
        console.info("Event received image Process End: ", new Date().getTime());
    }

};
