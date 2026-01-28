//Done
import { Filter } from 'bad-words';
import path from 'path';
import axios from "axios";
import { v4 as uuidv4 } from "uuid";
import { STATUS } from '../comman/constance';
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
import { ddbDocClient } from './dynamodb-document-client';
import { PutCommand, QueryCommand, QueryCommandInput } from "@aws-sdk/lib-dynamodb";
import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, CopyObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { CognitoIdentityProviderClient, AdminDisableUserCommand, AdminEnableUserCommand, GetUserCommand, } from "@aws-sdk/client-cognito-identity-provider";
import { Readable } from 'stream';
import { NfcBranchIoParams, TARGET_TYPE } from '../nfctags/nfcTagsType';
import { Courses } from '../../db/models/Courses';
import { Groups } from '../../db/models/Groups';
import { getAppSecrets } from '../comman/secrets';

const s3 = new S3Client({ region: process.env.AWS_REGION! });
const cognito = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION! });
export const formatEmailAsterisks = async (emilString: any) => {
    let splitEmail = emilString.split("@")
    let domain = splitEmail[1];
    let name = splitEmail[0];
    return name.substring(0, 3).concat("*********@").concat(domain)
}

export const cleanString = async (input: any) => {
    // Replace special chars (keep only letters, numbers, and spaces)
    const noSpecialChars = input.replace(/[^a-zA-Z0-9 ]/g, '');
    // Replace spaces with underscores and convert to lowercase
    const result = noSpecialChars.replace(/ /g, '_').toLowerCase();
    return result;
}

export const tenantIdExport = '146ae120-ef35-4f13-9f0d-a8cffcaf41c2';

export const isValidEmail = (email: any) => {
    // Regular expression for basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    // Additional check for top-level domain (at least 2 characters)
    const tldCheck = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return emailRegex.test(email) && tldCheck.test(email);
}
export const isValidPhoneNumber = (phone: any) => {
    // Regex pattern: + followed by country code (1-3 digits) and phone number (7-15 digits)
    const phoneRegex = /^\+\d{1,3}\d{7,10}$/;
    return phoneRegex.test(phone);
};

export const PutSignedUrlFunction = async (params: { Bucket: string; Key: string; ContentType?: string; Expires?: number; ContentMD5: string }) => {
    // const s3 = new AWS.S3();
    // const url = await s3.getSignedUrl('putObject', params);
    try {
        const command = new PutObjectCommand({
            Bucket: params.Bucket,
            Key: params.Key,
            ContentType: params.ContentType,
            ContentMD5: params.ContentMD5,
        });
        const url = await getSignedUrl(s3, command, { expiresIn: params.Expires ?? 300 });
        return url;
    } catch (error) {
        console.error("Error generating signed URL:", error);
        throw error;
    }
}
export const getSignedUrlFunction = async (params: any) => {
    // const s3 = new AWS.S3();
    // const url = await s3.getSignedUrl('getObject', params);
    try {
        const command = new GetObjectCommand({
            Bucket: params.Bucket,
            Key: params.Key,
        });

        const url = await getSignedUrl(s3, command, {
            expiresIn: params.Expires ?? 300,
        });
        return url;
    } catch (error) {
        console.error("Error generating signed URL:", error);
        throw error;
    }
}

export const getUserProfileUrl = async (profile_url?: string) => {
    let key = ""
    let res_200 = ''
    if (!profile_url) {
        res_200 = "profile-images/default-profile-image.png"; // Default profile image URL
    } else {
        key = profile_url;
        key = decodeURIComponent(key.replace(/\+/g, ' '));
        const ext = path.extname(key);
        res_200 = `resolution-${key?.replace(ext, "")}_200${ext}`;
    }
    let signedUrl_200 = '';
    if (res_200 !== "") {
        signedUrl_200 = await getSignedUrlFunction({
            Bucket: process.env.FISLL_ASSETS_BUCKET,
            Key: res_200,
            Expires: 3600, // URL valid for 1 hour     
        });
    }
    return signedUrl_200
}
export const getOptimizedImage = (profile_url?: string) => {
    const profileDomain = process.env.PROFILE_DOMAIN;
    if (!profile_url) {
        return ""
    }
    let key = profile_url
    key = decodeURIComponent(key.replace(/\+/g, ' '));
    const ext = path.extname(key);
    let res_200 = `/resolution-${key?.replace(ext, "")}_200${ext}`;
    return `${profileDomain}${res_200}`
}
export const getCourseThumbnailUrl = (thumbnail?: string) => {
    const profileDomain = process.env.PROFILE_DOMAIN;
    console.info("getCourseThumbnailUrl", thumbnail, profileDomain);
    if (!thumbnail) {
        return ""
    }
    return `${profileDomain}/${thumbnail}`
}
export const userDisableFunction = async (id: string) => {
    // const cognito = new AWS.CognitoIdentityServiceProvider()
    // const disableParam: any = {
    //     UserPoolId: process.env.USER_POOL,
    //     Username: id,
    // };
    try {
        // await cognito.adminDisableUser(disableParam).promise();

        // const secret = await getAppSecrets();
        const disableParams = {
            UserPoolId: process.env.USER_POOL!,
            // UserPoolId: secret.AWS_USER_POOL!,
            Username: id,
        };

        const command = new AdminDisableUserCommand(disableParams);
        await cognito.send(command);
        return true
    } catch (err) {
        console.error('adminDisableUser =>', err);
        return false
    }
}
export const userEnableFunction = async (id: string) => {
    // const cognito = new AWS.CognitoIdentityServiceProvider()
    // const enableParam: any = {
    //     UserPoolId: process.env.USER_POOL,
    //     Username: id,
    // };
    try {
        // await cognito.adminEnableUser(enableParam).promise();
        const disableParams = {
            UserPoolId: process.env.USER_POOL!,
            Username: id,
        };

        const command = new AdminEnableUserCommand(disableParams);
        await cognito.send(command);
        return true
    } catch (err) {
        console.error('adminEnableUser =>', err);
        return false
    }
}

export const checkFileExists = async (bucket: string, key: string) => {
    // const s3 = new AWS.S3();
    // const params = {
    //     Bucket: bucket,
    //     Key: key
    // };
    try {
        // await s3.headObject(params).promise();
        const command = new HeadObjectCommand({
            Bucket: bucket,
            Key: key,
        });
        await s3.send(command);
        return true;
    } catch (err: any) {
        if (err.name === "NotFound" || err.$metadata?.httpStatusCode === 404) {
            return false;
        }
        console.error("checkFileExists error:", err);
        return false;
        // throw err;
    }
}


export function getNextAvailableKey(existingKeys: string[], originalKey: string): string {
    const ext = path.extname(originalKey); // ".json"
    const base = originalKey.slice(0, -ext.length); // remove extension

    let index = 1;
    let nextKey = `${base}_${index}${ext}`;

    while (existingKeys.includes(nextKey)) {
        index++;
        nextKey = `${base}_${index}${ext}`;
    }

    return nextKey;
}

export async function appendToS3JsonFile(bucketName: string, objectKey: string, dataKey: string, newData: any) {
    // const s3 = new AWS.S3();
    console.info("appendToS3JsonFile bucketName", bucketName);
    try {
        let existingData: Record<string, any[]> = {};
        let oldFileData: Record<string, any[]> = {};

        const ext = path.extname(objectKey);
        const baseKey = objectKey.slice(0, -ext.length);

        // 1. Check if the file exists and its size
        let fileTooLarge = false;
        try {
            // const metadata = await s3.headObject({ Bucket: bucketName, Key: objectKey }).promise();
            const metadata = await s3.send(new HeadObjectCommand({ Bucket: bucketName, Key: objectKey }));
            fileTooLarge = (metadata.ContentLength ?? 0) >= MAX_FILE_SIZE;
        } catch (err: any) {
            if (err.code !== 'NotFound' && err.code !== 'NoSuchKey') {
                throw err;
            }
        }

        // 2. Rotate if needed
        if (fileTooLarge) {
            // List existing rotated files
            // const { Contents } = await s3.listObjectsV2({
            //     Bucket: bucketName,
            //     Prefix: baseKey + '_'
            // }).promise();
            const { Contents } = await s3.send(new ListObjectsV2Command({
                Bucket: bucketName,
                Prefix: baseKey + '_'
            }))
            const existingRotatedKeys = (Contents || [])
                .map(obj => obj.Key!)
                .filter(key => key.startsWith(baseKey + '_') && key.endsWith(ext));

            const newRotatedKey = getNextAvailableKey(existingRotatedKeys, objectKey);

            // Read current content before rotation
            // const currentFile = await s3.getObject({
            //     Bucket: bucketName,
            //     Key: objectKey
            // }).promise();
            const currentFile = await s3.send(new GetObjectCommand({
                Bucket: bucketName,
                Key: objectKey
            }))
            oldFileData = JSON.parse(currentFile.Body?.toString() || '{}');

            // Copy to new rotated key
            // await s3.copyObject({
            //     Bucket: bucketName,
            //     CopySource: `${bucketName}/${objectKey}`,
            //     Key: newRotatedKey
            // }).promise();
            await s3.send(new CopyObjectCommand({
                Bucket: bucketName,
                CopySource: `${bucketName}/${objectKey}`,
                Key: newRotatedKey
            }))
            // Delete original to start fresh
            // await s3.deleteObject({
            //     Bucket: bucketName,
            //     Key: objectKey
            // }).promise();
            await s3.send(new DeleteObjectCommand({
                Bucket: bucketName,
                Key: objectKey
            }))
            console.info(`File rotated: ${objectKey} → ${newRotatedKey}`);
        }

        // 3. Load latest content (either existing or fresh)
        try {
            // const file = await s3.getObject({ Bucket: bucketName, Key: objectKey }).promise();
            const file = await s3.send(new GetObjectCommand({ Bucket: bucketName, Key: objectKey }));
            // console.log("appendToS3JsonFile file", file);
            // existingData = JSON.parse(file.Body?.toString() || '{}');
            let bodyString = "";

            if (file.Body instanceof Readable) {
                const chunks: any[] = [];
                for await (const chunk of file.Body) {
                    chunks.push(chunk);
                }
                bodyString = Buffer.concat(chunks).toString("utf-8");
            } else if (file.Body instanceof Uint8Array) {
                bodyString = Buffer.from(file.Body).toString("utf-8");
            } else {
                throw new Error("Unsupported S3 Body type");
            }

            existingData = JSON.parse(bodyString || "{}");
            console.info("appendToS3JsonFile existingDataexistingData", existingData);
        } catch (err: any) {
            if (err.code === 'NoSuchKey') {
                existingData = {};
            } else {
                throw err;
            }
        }

        // 4. Append new data
        if (!existingData[dataKey]) existingData[dataKey] = [];
        existingData[dataKey].push(newData);

        // 5. Upload updated file
        // await s3.putObject({
        //     Bucket: bucketName,
        //     Key: objectKey,
        //     Body: JSON.stringify(existingData, null, 2),
        //     ContentType: 'application/json'
        // }).promise();
        console.info("appendToS3JsonFile to S3 JSON file pre", JSON.stringify(existingData, null, 2))
        await s3.send(new PutObjectCommand({
            Bucket: bucketName,
            Key: objectKey,
            Body: JSON.stringify(existingData, null, 2),
            ContentType: 'application/json'
        }))
        console.info(`appendToS3JsonFile data to ${objectKey}`);

    } catch (error) {
        console.error('Error appending to S3 JSON file:', error);
        throw error;
    }
}


export async function storeUserLogActivity(userId: string, type: string, data: string | object, tableName: string) {
    try {
        const createdAt = Date.now().toString();

        const activity = await ddbDocClient.send(
            new PutCommand({
                TableName: tableName,
                Item: {
                    user_id: userId,
                    timestamp: createdAt,
                    type,
                    data: typeof data === "string" ? data : JSON.stringify(data),
                },
            })
        );

        console.info("User activity stored successfully", activity);
        return true
    } catch (error) {
        console.error("Error storing user log activity:", error);
        throw error;
    }
}

export async function GenaralAppendToS3JsonFile(bucketName: string, dataKey: string, newData: any) {
    // const s3 = new AWS.S3();
    const genaralJsonFile = 'user-logs/genaral_users_logs.json'
    try {
        let existingData: Record<string, any[]> = {};
        try {
            // const file = await s3.getObject({ Bucket: bucketName, Key: genaralJsonFile }).promise();
            const file = await s3.send(new GetObjectCommand({
                Bucket: bucketName, Key: genaralJsonFile
            }));
            let bodyString = "";

            if (file.Body instanceof Readable) {
                const chunks: any[] = [];
                for await (const chunk of file.Body) {
                    chunks.push(chunk);
                }
                bodyString = Buffer.concat(chunks).toString("utf-8");
            } else if (file.Body instanceof Uint8Array) {
                bodyString = Buffer.from(file.Body).toString("utf-8");
            } else {
                throw new Error("Unsupported S3 Body type");
            }

            existingData = JSON.parse(bodyString || "{}");
            console.info("appendToS3JsonFile existingDataexistingData", existingData);
            // existingData = JSON.parse(file.Body?.toString() || '{}');
        } catch (err: any) {
            if (err.code === 'NoSuchKey') {
                existingData = {};
            } else {
                throw err;
            }
        }
        // 4. Append new data
        if (!existingData[dataKey]) existingData[dataKey] = [];
        existingData[dataKey].push(newData);
        // 5. Upload updated file
        // await s3.putObject({
        //     Bucket: bucketName,
        //     Key: genaralJsonFile,
        //     Body: JSON.stringify(existingData, null, 2),
        //     ContentType: 'application/json'
        // }).promise();
        await s3.send(new PutObjectCommand({
            Bucket: bucketName,
            Key: genaralJsonFile,
            Body: JSON.stringify(existingData, null, 2),
            ContentType: 'application/json'
        }));
        console.info(`Appended data to ${genaralJsonFile}`);
    } catch (error) {
        console.error('Error appending to S3 JSON file:', error);
        // throw error;
    }
}

export const getUserDataFromToken = async (userToken: string) => {
    console.info("userToken ====> ", userToken);
    let getuser = {};
    try {
        // const cognito = new AWS.CognitoIdentityServiceProvider();
        // const userParam = {
        //     AccessToken: userToken,
        // };
        // getuser = await cognito.getUser(userParam).promise();
        const userParam = {
            AccessToken: userToken,
        };
        const getuser = await cognito.send(new GetUserCommand(userParam));
        console.info("getUserData => ", "Status:failed", "User => ", { getuser });
        return getuser;
    } catch (err) {
        console.error("getUserData => ", "Status:failed", "Error => ", err);
        return getuser;
    }
};

export const maskBadWord = (input: string) => {
    const filter = new Filter();
    const tokens = input.match(/\b\w+\b/g); // Extract actual words

    let output = input;

    if (tokens) {
        tokens.forEach(token => {
            if (filter.isProfane(token)) {
                const masked = '*'.repeat(token.length);
                // Replace only exact whole words (preserving original format)
                const regex = new RegExp(`\\b${token}\\b`, 'g');
                output = output.replace(regex, masked);
            }
        });
    }
    return output;
}


const getCountLastElevatedQueryKey = async (params: QueryCommandInput) => {
    let itemscount: any = 0;
    let itemsExclusiveStartKeyc: any = null;
    try {
        do {
            // const scanResult = await docClient.query(params).promise();
            const scanResult = await ddbDocClient.send(new QueryCommand(params));
            itemscount += scanResult.Count;
            itemsExclusiveStartKeyc = scanResult.LastEvaluatedKey || null;
            if (scanResult.LastEvaluatedKey !== undefined) {
                params.ExclusiveStartKey = scanResult.LastEvaluatedKey;
            }
        } while (itemsExclusiveStartKeyc !== null);
        return itemscount;
    } catch (error) {
        console.error("getRecordLastEvaluatedKey Error", error);
    }
};

export default getCountLastElevatedQueryKey;
export const SHORT_CACHE_TIME = 60 * 5;

export async function createBranchIODeepLink(user_id: string, reel_id: string, type: string = 'reel', reelTitle?: any, thumbnailUrl?: any) {

    try {

        const secret = await getAppSecrets();
        const deepLinkPreviewUrl = process.env.DEEP_LINK_PREVIEW_URL;
        const fallbackUrl = `${deepLinkPreviewUrl}?title=${encodeURIComponent('Check out this reel ' + reelTitle + " on FISLL")}&description=${encodeURIComponent('Shared via FISLL')}&image=${encodeURIComponent(thumbnailUrl)}&url=${encodeURIComponent('https://fisll.saasified.me')}`
        // const branchKey = process.env.BRANCH_KEY;
        const branchKey = secret.BRANCH_KEY;
        const url = 'https://api2.branch.io/v1/url';
        const payload = {
            branch_key: branchKey,
            channel: 'api',
            feature: 'sharing',
            campaign: 'social_share',
            data: {
                '$canonical_identifier': `reels/${reel_id}`,
                '$og_title': 'Check out this reel ' + reelTitle,
                '$og_description': 'Shared via FISLL',
                '$fallback_url': fallbackUrl,
                custom_data: {
                    reel_id: reel_id,
                    referrer: user_id,
                    type: type,
                },
                '$desktop_url': '',
                '$ios_url': 'https://testflight.apple.com/join/nAEYgfyZ',
                '$android_url': 'https://play.google.com/store/apps/details?id=com.fisll.dev&hl=en_IN'
            }
        };

        const response = await axios.post(url, payload, {
            headers: { 'Content-Type': 'application/json' }
        });

        console.info('Create Branch link:', response.data.url);
        return { success: true, message: 'Deep Link created successfully.', link: response.data.url };
    } catch (error) {
        console.error("testBranchDeepLink:Error", error);
        return { success: false, message: "Failed Deep Link creation.", link: '' };
    }

};

export async function createBranchIOCourseDeepLink(user_id: string, course_id: string, type: string = 'course', courseTitle?: any, thumbnailUrl?: any) {
    try {
        console.info("Thumbnail URL -->", thumbnailUrl);
        const secret = await getAppSecrets();
        const deepLinkPreviewUrl = process.env.DEEP_LINK_PREVIEW_URL;
        const fallbackUrl = `${deepLinkPreviewUrl}?title=${encodeURIComponent('Check out this game ' + courseTitle + " on FISLL")}&description=${encodeURIComponent('Shared via FISLL')}&image=${encodeURIComponent(thumbnailUrl)}&url=${encodeURIComponent('https://fisll.saasified.me')}`
        // const branchKey = process.env.BRANCH_KEY;
        const branchKey = secret.BRANCH_KEY;
        const url = 'https://api2.branch.io/v1/url';
        const payload = {
            branch_key: branchKey,
            channel: 'api',
            feature: 'sharing',
            campaign: 'social_share',
            data: {
                '$canonical_identifier': `courses/${course_id}`,
                '$og_title': 'Check out this game ' + courseTitle,
                '$og_description': 'Shared via FISLL',
                '$fallback_url': fallbackUrl,
                custom_data: {
                    course_id,
                    referrer: user_id,
                    type,
                },
                '$desktop_url': '',
                '$ios_url': 'https://testflight.apple.com/join/nAEYgfyZ',
                '$android_url': 'https://play.google.com/store/apps/details?id=com.fisll.dev&hl=en_IN'
            }
        };

        const response = await axios.post(url, payload, {
            headers: { 'Content-Type': 'application/json' }
        });

        console.info('Create Branch link:', response.data.url);

        const json_deep_link = {
            updated: false,
            deep_link: response.data.url,
        }

        const string_deep_link = JSON.stringify(json_deep_link);

        await Courses.update({ deep_link: string_deep_link }, { where: { id: course_id } });

        return { success: true, message: 'Deep Link created successfully.', link: response.data.url };
    } catch (error) {
        console.error("testBranchDeepLink:Error", error);
        return { success: false, message: "Failed Deep Link creation.", link: '' };
    }
}

export async function createBranchIOGroupsDeepLink(user_id: string, group_id: string, _type: string = 'public', groupTitle?: any, thumbnailUrl?: any, group_agora_id?: any) {
    try {
        console.info("Thumbnail URL -->", thumbnailUrl);
        const secret = await getAppSecrets();
        const deepLinkPreviewUrl = process.env.DEEP_LINK_PREVIEW_URL;
        const fallbackUrl = `${deepLinkPreviewUrl}?title=${encodeURIComponent('Follow this link to join my group ' + groupTitle + " on FISLL")}&description=${encodeURIComponent('Shared via FISLL')}&image=${encodeURIComponent(thumbnailUrl)}&url=${encodeURIComponent('https://fisll.saasified.me')}`
        // const branchKey = process.env.BRANCH_KEY;
        const branchKey = secret.BRANCH_KEY;
        const url = 'https://api2.branch.io/v1/url';
        const payload = {
            branch_key: branchKey,
            channel: 'api',
            feature: 'inviting',
            campaign: 'group_invite',
            data: {
                '$canonical_identifier': `groups/${group_id}`,
                '$og_title': 'Follow this link to join my group ' + groupTitle,
                '$og_image_url': thumbnailUrl,
                '$og_description': 'Shared via FISLL',
                '$fallback_url': fallbackUrl,
                custom_data: {
                    id: group_id,
                    group_id: group_agora_id,
                    referrer: user_id,
                    type: "chat",
                    conversationType: "GROUP",
                },
                '$desktop_url': '',
                '$ios_url': 'https://testflight.apple.com/join/nAEYgfyZ',
                '$android_url': 'https://play.google.com/store/apps/details?id=com.fisll.dev&hl=en_IN'
            }
        };

        const response = await axios.post(url, payload, {
            headers: { 'Content-Type': 'application/json' }
        });

        console.info('Create Branch link:', response.data.url);

        const deep_link = response.data.url;

        await Groups.update({ invite_link: deep_link }, { where: { id: group_id } });

        return { success: true, message: 'Deep Link created successfully.', link: response.data.url };
    } catch (error) {
        console.error("testBranchDeepLink:Error", error);
        return { success: false, message: "Failed Deep Link creation.", link: '' };
    }
}

export async function updateBranchIODeepLink(user_id: string, link: string, payload: any) {
    try {
        const { group_id, groupTitle, thumbnailUrl, type, group_agora_id } = payload;

        if (!link) {
            console.warn("updateBranchIODeepLink: No link provided to update.");
            // Optionally, create a new link if one doesn't exist
            return createBranchIOGroupsDeepLink(user_id, group_id, type, groupTitle, thumbnailUrl, group_agora_id);
        }
        // const branchKey = process.env.BRANCH_KEY;
        // const branchSecret = process.env.BRANCH_SECRET;
        const secret = await getAppSecrets();
        const branchKey = secret.BRANCH_KEY;
        const branchSecret = secret.BRANCH_SECRET;
        const url = 'https://api2.branch.io/v1/url';
        const deepLinkPreviewUrl = process.env.DEEP_LINK_PREVIEW_URL;
        const fallbackUrl = `${deepLinkPreviewUrl}?title=${encodeURIComponent('Follow this link to join my group ' + groupTitle + " on FISLL")}&description=${encodeURIComponent('Shared via FISLL')}&image=${encodeURIComponent(thumbnailUrl)}&url=${encodeURIComponent('https://fisll.saasified.me')}`

        const updatePayload = {
            branch_key: branchKey,
            branch_secret: branchSecret,
            data: {
                '$canonical_identifier': `groups/${group_id}`,
                '$og_title': 'Follow this link to join my group ' + groupTitle,
                '$og_image_url': thumbnailUrl,
                '$og_description': 'Shared via FISLL',
                '$fallback_url': fallbackUrl,
                custom_data: {
                    id: group_id,
                    group_id: group_agora_id,
                    referrer: user_id,
                    type: "chat",
                    conversationType: "GROUP",
                },
                '$desktop_url': '',
                '$ios_url': 'https://testflight.apple.com/join/nAEYgfyZ',
                '$android_url': 'https://play.google.com/store/apps/details?id=com.fisll.dev&hl=en_IN'
            }
        };

        const response = await axios.put(url, updatePayload, {
            headers: { 'Content-Type': 'application/json', accept: "application/json" },
            withCredentials: true,
            params: {
                url: link,
            }
        });

        console.info('Update Branch link response:', response.data);
        return { success: true, message: 'Deep Link updated successfully.', link: link };
    } catch (error: any) {
        console.error('Status:', error);
        return { success: false, message: "Failed Deep Link updation.", link: '' };
    }
}

export async function createBranchIONfcLink({ user_id, nfc_id, nfc_token, target_type, target_id, thumbnailUrl, title, challenge, category }: NfcBranchIoParams) {
    try {
        const secret = await getAppSecrets();
        const deepLinkPreviewUrl = process.env.DEEP_LINK_PREVIEW_URL;
        const fallbackUrl = `${deepLinkPreviewUrl}?title=${encodeURIComponent(`Check out this ${target_type} ${title} on FISLL`)}&description=${encodeURIComponent('Shared via FISLL')}&image=${encodeURIComponent(thumbnailUrl)}&url=${encodeURIComponent('https://fisll.saasified.me')}`
        const branchKey = secret.BRANCH_KEY;
        // const branchKey = process.env.BRANCH_KEY;
        const url = 'https://api2.branch.io/v1/url';
        const payload = {
            branch_key: branchKey,
            channel: 'api',
            feature: 'sharing',
            campaign: 'nfc_share',
            data: {
                '$canonical_identifier': `${target_type}/${target_id}`,
                '$og_title': 'Check out this ' + target_type,
                '$og_description': 'Shared via FISLL',
                '$fallback_url': fallbackUrl,
                custom_data: {
                    nfc_id,
                    referrer: user_id,
                    nfc_token,
                    ...(target_type === TARGET_TYPE.REEL && { type: TARGET_TYPE.REEL, reel_id: target_id }),
                    ...(target_type === TARGET_TYPE.GAME && { type: 'course', course_id: target_id }),
                    ...(target_type === TARGET_TYPE.PROFILE && { type: 'referral', id: target_id }),
                    ...(target_type === TARGET_TYPE.CHALLENGE && { type: 'challenge', hashtag: challenge, category: category }),
                    ...(target_type === TARGET_TYPE.BADGE && { type: 'badge', id: target_id }),
                    ...(target_type === TARGET_TYPE.SUB_TITLE && { type: 'sub_title', id: target_id }),
                    ...(target_type === TARGET_TYPE.XP && { type: 'xp', id: target_id }),

                    thumbnailUrl
                },
                '$desktop_url': '',
                '$ios_url': 'https://testflight.apple.com/join/nAEYgfyZ',
                '$android_url': 'https://play.google.com/store/apps/details?id=com.fisll.dev&hl=en_IN'
            }
        };

        const response = await axios.post(url, payload, {
            headers: { 'Content-Type': 'application/json' }
        });

        console.info('Create Branch link:', response.data.url);
        return { success: true, message: 'Deep Link created successfully.', link: response.data.url };
    } catch (error) {
        console.error("testBranchDeepLink:Error", error);
        return { success: false, message: "Failed Deep Link creation.", link: '' };
    }

};

export async function updateBranchIONfcDeepLink(user_id: string, link: string, payload: NfcBranchIoParams) {
    try {
        const { thumbnailUrl, target_type, target_id, title, nfc_id, nfc_token, challenge, category } = payload;

        if (!link) {
            console.warn("updateBranchIODeepLink: No link provided to update.");
            // Optionally, create a new link if one doesn't exist
            return createBranchIONfcLink({ user_id, thumbnailUrl, target_type, target_id, title, nfc_id, nfc_token, challenge, category });
        }

        const secret = await getAppSecrets();
        const branchKey = secret.BRANCH_KEY;
        const branchSecret = secret.BRANCH_SECRET;
        // const branchKey = process.env.BRANCH_KEY;
        // const branchSecret = process.env.BRANCH_SECRET;
        const url = 'https://api2.branch.io/v1/url';
        const deepLinkPreviewUrl = process.env.DEEP_LINK_PREVIEW_URL;
        const fallbackUrl = `${deepLinkPreviewUrl}?title=${encodeURIComponent(`Check out this ${target_type} ${title} on FISLL`)}&description=${encodeURIComponent('Shared via FISLL')}&image=${encodeURIComponent(thumbnailUrl)}&url=${encodeURIComponent('https://fisll.saasified.me')}`

        const updatePayload = {
            branch_key: branchKey,
            branch_secret: branchSecret,
            data: {
                '$canonical_identifier': `${target_type}/${target_id}`,
                '$og_title': 'Check out this ' + target_type,
                '$og_description': 'Shared via FISLL',
                '$fallback_url': fallbackUrl,
                custom_data: {
                    nfc_id,
                    referrer: user_id,
                    nfc_token,
                    ...(target_type === TARGET_TYPE.REEL && { type: TARGET_TYPE.REEL, reel_id: target_id }),
                    ...(target_type === TARGET_TYPE.GAME && { type: 'course', course_id: target_id }),
                    ...(target_type === TARGET_TYPE.PROFILE && { type: 'referral', id: target_id }),
                    ...(target_type === TARGET_TYPE.CHALLENGE && { type: 'challenge', hashtag: challenge, category: category }),
                    ...(target_type === TARGET_TYPE.BADGE && { type: 'badge', id: target_id }),
                    ...(target_type === TARGET_TYPE.SUB_TITLE && { type: 'sub_title', id: target_id }),
                    ...(target_type === TARGET_TYPE.XP && { type: 'xp', id: target_id }),
                    thumbnailUrl
                },
                '$desktop_url': '',
                '$ios_url': 'https://testflight.apple.com/join/nAEYgfyZ',
                '$android_url': 'https://play.google.com/store/apps/details?id=com.fisll.dev&hl=en_IN'
            }
        };

        const response = await axios.put(url, updatePayload, {
            headers: { 'Content-Type': 'application/json', accept: "application/json" },
            withCredentials: true,
            params: {
                url: link,
            }
        });

        console.info('Update Branch link response:', response.data);
        return { success: true, message: 'Deep Link updated successfully.', link: link };
    } catch (error: any) {
        console.error('Status:', error);
        return { success: false, message: "Failed Deep Link updation.", link: '' };
    }
}

export function getDisplayStatus(video: { system_status?: string, user_status?: string }) {
    return video.system_status && video.system_status !== STATUS.complete.value
        ? video.system_status
        : video?.user_status;
}

export function generateRefferalUUIDCode() {
    // Generate UUID
    const uuid = uuidv4().replace(/-/g, "");
    // Convert part of it to base36 and take first 6 characters
    return parseInt(uuid.substring(0, 8), 16).toString(36).substring(0, 6).toUpperCase();
}
export function formatDateForAmplitude(date: Date) {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0'); // Months start from 0
    const dd = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    return `${yyyy}${mm}${dd}T${hh}`;
}

export async function generateBranchReferralLink(refferalCode: string, user: any) {
    try {
        // const fallbackUrl = `${process.env.DEEP_LINK_PREVIEW_URL}?title=${encodeURIComponent('Check out this reel ' + reelTitle + " on FISLL")}&description=${encodeURIComponent('Shared via FISLL')}&image=${encodeURIComponent(thumbnailUrl)}&url=${encodeURIComponent('https://fisll.saasified.me')}`
        const secret = await getAppSecrets();
        const branchKey = secret.BRANCH_KEY;
        // const branchKey = process.env.BRANCH_KEY;
        const url = 'https://api2.branch.io/v1/url';
        const payload = {
            branch_key: branchKey,
            channel: 'api',
            feature: 'sharing',
            campaign: 'social_share',
            data: {
                '$canonical_identifier': `referral/${refferalCode}`,
                '$og_title': "Referral SignUp",
                '$og_description': 'Shared via FISLL',
                // '$fallback_url': fallbackUrl,
                custom_data: {
                    type: 'referral',
                    referreal_code: refferalCode,
                    user_id: user.id,
                    userData: JSON.stringify(user)
                },
                '$desktop_url': '',
                '$ios_url': 'https://testflight.apple.com/join/nAEYgfyZ',
                '$android_url': 'https://play.google.com/store/apps/details?id=com.fisll.dev&hl=en_IN'
            }
        };

        const response = await axios.post(url, payload, {
            headers: { 'Content-Type': 'application/json' }
        });

        console.info('Create Branch link:', response.data.url);
        return response.data.url;
    } catch (error) {
        console.error("generateBranchReferralLink:Error", error);
        return '';
    }

}

export const getThumbnailUrlFromStreamUrl = (url: string) => {
    if (!url) return "";
    return url?.replace(".m3u8", ".0000000.jpg");
}

export function findDuplicatesByTwoKeys(array: any[], key1: string, key2: string) {
    const seen = new Set();
    const duplicates = [];
    for (const item of array) {
        const compositeKey = `${item[key1]}|${item[key2]}`; // Unique combined key
        if (seen.has(compositeKey)) {
            duplicates.push(item);
        } else {
            seen.add(compositeKey);
        }
    }
    return duplicates;
}
export const addHashInTags = (tags: string) => {
    return tags.split(",").map((t: string) => {
        let tag = t.trim().toLowerCase();
        if (!tag.startsWith("#")) {
            tag = `#${tag}`;
        }
        return tag;
    });

}
export const checkAdminAuthorization = (event: any, adminOnlyOperations: any[] = []): { success: boolean; message: string; } | null => {
    if (adminOnlyOperations?.includes(event?.info?.fieldName) && !event.identity?.groups?.includes('admin')) {
        return { success: false, message: "You are not authorized to perform this action." };
    }
    return null;
}

export const isValidUUID = (id: any) =>
    typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export const checkAppVersionAuthorization = async (event: any): Promise<{ success: boolean; message: string; } | null> => {
    try {
        if (event.request.headers['device-type'] === 'mobile' && event.request.headers['app-version'] != '1.0.0') {
            console.info("checkAppVersionAuthorization");
            return { success: false, message: "App version is not supported." };
        }
        return null;
    } catch (error) {
        console.error("checkAppVersionAuthorization:Error", error);
        return { success: false, message: "App version is not supported." };
    }
}
