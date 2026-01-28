import { likeRequest } from "../models/video";
// const AWS = require('aws-sdk');
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { PutCommand, DeleteCommand, UpdateCommand, BatchGetCommand } from "@aws-sdk/lib-dynamodb";

export async function videoLike(likeReq:likeRequest) {
    
    // const docClient = new AWS.DynamoDB.DocumentClient();
    // we have push same pk for all hostory becouse we need use sort in query devive_history
    try{
        if(likeReq.like) {
            let insertValue = {
                pk: `POST#${likeReq.video_id}`,
                sk: `USER#${likeReq.id}`,
                like: likeReq.like,        
            }
            const params = {
                TableName: process.env.VIDEO_LIKE_COMMENT_TABLE,
                Item: insertValue
            }
            await ddbDocClient.send(new PutCommand(params));
        }else{
            const deleteRequest = {
                TableName: process.env.VIDEO_LIKE_COMMENT_TABLE,
                Key: {
                        pk: `POST#${likeReq.video_id}`,
                        sk: `USER#${likeReq.id}`,                
                    }
                };
                await ddbDocClient.send(new DeleteCommand(deleteRequest));
            }         
        const countKey = {
            pk: `POST#${likeReq.video_id}`,
            sk: `COUNT`,
        };
const updateCountParams = {
            TableName: process.env.VIDEO_LIKE_COMMENT_TABLE,
            Key: countKey,
            UpdateExpression: 'SET like_count = if_not_exists(like_count, :zero) + :inc',
            ExpressionAttributeValues: {
                ':inc': likeReq.like ? 1 : -1,
                ':zero': 0
            },
            ReturnValues: 'UPDATED_NEW' as const
        };

        const countResult = await ddbDocClient.send(new UpdateCommand(updateCountParams));
        const total_like = countResult?.Attributes?.like_count || 0        
        return {success: true, message: 'Video like processed successfully', video_id:likeReq.video_id, total_like:total_like};

    } catch (error) {
        console.error('Error processing video like:', error);
        return {success: false, message: 'Error processing video like'}
    }
}

export async function getVideoLikes(userId: string) {
    // const docClient = new AWS.DynamoDB.DocumentClient();
    const videoIds = Array.from({ length: 20 }, (_, i) => (i + 1).toString());
 
    const userLikeKeys = videoIds.map(videoId => ({
        pk: `POST#${videoId}`,
        sk: `USER#${userId}`
    }));
 
    const likeCountKeys = videoIds.map(videoId => ({
        pk: `POST#${videoId}`,
        sk: `COUNT`
    }));
 
    const keys = [...userLikeKeys, ...likeCountKeys];
 
    const params = {
        RequestItems: {
            [process.env.VIDEO_LIKE_COMMENT_TABLE!]: {
                Keys: keys,
            },
        },
    };
 
    try {
        const response = await ddbDocClient.send(new BatchGetCommand(params));
        const items = response.Responses?.[process.env.VIDEO_LIKE_COMMENT_TABLE!] || [];
 
        const results = videoIds.map(videoId => {
            const userLike = items.find((i:any) => i.pk === `POST#${videoId}` && i.sk === `USER#${userId}`);
            const likeCount = items.find((i:any) => i.pk === `POST#${videoId}` && i.sk === `COUNT`);
 
            return {
                video_id: videoId,
                liked: !!userLike,
                total_like: likeCount?.like_count || "0"
            };
        });
 
        return results;
    } catch (error) {
        console.error('Batch get error:', error);
        return [];
    }
}

