import path from "path";
import sharp from "sharp";
// import { Courses } from "../../models";
import { Courses } from "../../db/models/Courses";
import { moderateContent } from "../helper/imageRekognition";
import { moderationRules } from "../starterprograms/course-task-video-converter";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, GetObjectCommandOutput } from "@aws-sdk/client-s3";
import { Readable } from "stream";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";
const s3 = new S3Client({ region: process.env.AWS_REGION! });

const IMAGE_QUALITY = 10;
export const handler: any = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    try {
        // Get the uploaded file from S3
        const bucket = event.Records[0].s3.bucket.name;
        const key = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));
        const ext = path.extname(key);
        // const imageObject = await s3.getObject({ Bucket: bucket, Key: key }).promise();
        const imageObject = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        const { approved, requiresReview } = await moderateContent(bucket, key, moderationRules, "image");
        console.info("Moderation result Image: ", JSON.stringify({ approved, requiresReview }, null, 2));
        if (approved) {
            const resizedImage = await imageCompressor(imageObject, ext);
            const newKey = key.replace("original", "optimized");
            if (resizedImage) {
                // await s3.putObject({
                //     Bucket: bucket,
                //     Key: `${newKey}`,
                //     Body: resizedImage,
                //     ContentType: `image/${ext}`,
                // }).promise();
                await s3.send(new PutObjectCommand({
                    Bucket: bucket,
                    Key: `${newKey}`,
                    Body: resizedImage,
                    ContentType: `image/${ext}`,
                }));
                await Courses.update({ thumbnail: newKey, deep_link: JSON.stringify({ updated: true }) }, { where: { thumbnail: key } });
                console.info("Image resized and uploaded successfully");
            } else {
                console.error("failed to resize image", key,);
            } sharp
            console.info("Image resized and uploaded successfully");
        } else {
            // await s3.deleteObject({
            //     Bucket: bucket,
            //     Key: key
            // }).promise();
            await s3.send(new DeleteObjectCommand({
                Bucket: bucket,
                Key: key
            }));
            console.info("image get removed from bucket", bucket, key);
        }
    } catch (error) {
        console.error('game image processing Error:', error);
        throw error;
    }
};

export const imageCompressor = async (imageObject: GetObjectCommandOutput, format: string) => {
    try {
        if (!imageObject?.Body) return null;
        // const imageBuffer = imageObject.Body as Buffer
        // Convert Body to Buffer safely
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
            imageBuffer = imageObject.Body as any;
            // throw new Error("Unsupported Body type");
        }
        const baseFormat = format.replace('.', '') as keyof sharp.FormatEnum;
        let transformedImage: sharp.Sharp;
        const transformer = sharp(imageBuffer).rotate();
        if (baseFormat === "jpeg" || baseFormat === "jpg") {
            transformedImage = transformer.jpeg({ quality: IMAGE_QUALITY });
        } else if (baseFormat === "png") {
            transformedImage = transformer.png({ quality: IMAGE_QUALITY, compressionLevel: 9 });
        } else if (baseFormat === "webp") {
            transformedImage = transformer.webp({ quality: IMAGE_QUALITY });
        } else {
            transformedImage = transformer;
        }
        const resizedImage = await transformedImage.toBuffer();
        return resizedImage;
    } catch (error) {
        console.error('image compressor Error:', error);
        return null;
    }
}
