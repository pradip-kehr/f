import { SubmitSessionRequest } from "../models/usermatrix";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
    DynamoDBDocumentClient,
    PutCommand,
    BatchWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import axios from "axios";
import AdmZip from "adm-zip";
import zlib from 'zlib';
import { getAppSecrets } from "../comman/secrets";
import { addCustomLog } from "../helper/addCustomeLog";

// Initialize DynamoDB Client
const client = new DynamoDBClient({});
const ddbDocClient = DynamoDBDocumentClient.from(client);

const SESSION_TABLE = process.env.SESSION_TABLE!;

const COMMENT_TABLE = process.env.COMMENT_TABLE!;

export const getUserMatrix = async (
    username: string,
    page: string,
    pageSize: string,
    search: string
) => {
    try {
        return {
            data: [],
            page: page,
            total: 0,
            pageSize: pageSize,
            message: "User Matrix fetch successfully",
            success: true,
        };
    } catch (error) {
        console.error("getUserMatrix:error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "get_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            data: [],
            page: page,
            total: 0,
            pageSize: pageSize,
            message: "There was some problem while fetching User Matrix.",
            success: false,
        };
    }
};
export const addUserMatrix = async (session: SubmitSessionRequest, username: string) => {
    try {
        const { sessionId, userId, startTime, endTime, totalDuration, events } =
            session;

        // 1. Build session item
        const sessionItem = {
            pk: `USER#${userId}`,
            sk: `SESSION#${sessionId}`,
            sessionId,
            userId,
            startTime,
            endTime,
            totalDuration,
            itemType: "SESSION",
        };

        await ddbDocClient.send(
            new PutCommand({
                TableName: SESSION_TABLE,
                Item: sessionItem,
            })
        );

        // 2. Build event items
        const eventItems = events?.map((ev) => ({
            pk: `USER#${userId}`,
            sk: `EVENT#${ev.timestamp}#${ev.eventType}`,
            sessionId,
            eventType: ev.eventType,
            name: ev.name,
            timestamp: ev.timestamp,
            duration: ev.duration,
            itemType: "EVENT",
        }));

        // 3. Combine all items
        const allItems = eventItems;
        if (allItems && allItems.length > 0) {
            // 4. Batch in chunks of 25 (DynamoDB limit)
            const chunks: (typeof allItems)[] = [];
            for (let i = 0; i < allItems.length; i += 25) {
                chunks.push(allItems.slice(i, i + 25));
            }

            // 5. Execute batch writes
            for (const chunk of chunks) {
                const requestItems = chunk.map((item) => ({
                    PutRequest: { Item: item },
                }));

                await ddbDocClient.send(
                    new BatchWriteCommand({
                        RequestItems: {
                            [COMMENT_TABLE]: requestItems,
                        },
                    })
                );
            }
        }

        return {
            message: "User Matrix added successfully",
            success: true,
        };
    } catch (error) {
        console.error("addUserMatrix:error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "add_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            message: "There was some problem while adding User Matrix.",
            success: false,
        };
    }
};
export const getUserMatrixFromAmplitude = async (start: string, end: string, username: string) => {
    try {
        const url = `https://amplitude.com/api/2/export?start=${start}&end=${end}`;
        const secret = await getAppSecrets();
        const AmplitudeApiKey = secret.AMPLITUDE_API_KEY || "";
        const AmplitudeApiSecret = secret.AMPLITUDE_API_SECRET || "";
        const auth = Buffer.from(`${AmplitudeApiKey}:${AmplitudeApiSecret}`).toString('base64');
        // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');     
        const response = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            responseType: 'arraybuffer',
        })
        console.info("getUserMatrixFromAmplitude:response", response);

        const events: any[] = [];
        if (!!response.data) {
            const zip = new AdmZip(response.data);
            zip.getEntries().forEach(entry => {
                const gzBuffer = entry.getData();
                const decompressedBuffer = zlib.gunzipSync(gzBuffer);
                const content = decompressedBuffer.toString('utf8');
                const lines = content.split('\n');
                lines.forEach(line => {
                    if (line.trim()) {
                        const eventObj = JSON.parse(line);
                        let arr = {
                            pk: `USER#${eventObj.user_id}`,
                            sk: `EVENT#${eventObj.event_id}#UUID${eventObj.uuid}`,
                            amplitude_id: eventObj.amplitude_id,
                            app: eventObj.app,
                            city: eventObj.city,
                            client_event_time: eventObj.client_event_time,
                            client_upload_time: eventObj.client_upload_time,
                            country: eventObj.country,
                            data_type: eventObj.data_type,
                            event_properties: JSON.stringify(eventObj.event_properties),
                            event_time: eventObj.event_time,
                            event_type: eventObj.event_type,
                            ip_address: eventObj.ip_address,
                            language: eventObj.language,
                            library: eventObj.library,
                            location_lat: eventObj.location_lat,
                            location_lng: eventObj.location_lng,
                            device_id: eventObj.device_id,
                            device_family: eventObj.device_family,
                            device_model: eventObj.device_model,
                            device_type: eventObj.device_type,
                            event_id: eventObj.event_id,
                            groups: JSON.stringify(eventObj.groups),
                            os_name: eventObj.os_name,
                            os_version: eventObj.os_version,
                            partner_id: eventObj.partner_id,
                            paying: eventObj.paying,
                            plan: JSON.stringify(eventObj.plan),
                            platform: eventObj.platform,
                            processed_time: eventObj.processed_time,
                            region: eventObj.region,
                            sample_rate: eventObj.sample_rate,
                            server_received_time: eventObj.server_received_time,
                            server_upload_time: eventObj.server_upload_time,
                            session_id: eventObj.session_id,
                            source_id: eventObj.source_id,
                            start_version: eventObj.start_version,
                            user_creation_time: eventObj.user_creation_time,
                            user_id: eventObj.user_id,
                            user_properties: JSON.stringify(eventObj.user_properties),
                            uuid: eventObj.uuid,
                            version_name: eventObj.version_name
                        }
                        events.push(arr);
                    }
                });
            });
        }
        return events;
    } catch (error) {
        console.error("getUserMatrixFromAmplitude Error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "get_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return error;
    }
};
export const getUserMatrixByUserId = async (userId: string, start: string, end: string, username: string) => {
    try {
        const amplitudeEndpoint = process.env.AMPLITUDE_ENDPOINT!;
        const url = `${amplitudeEndpoint}/export?start=${start}&end=${end}`;
        const secret = await getAppSecrets();
        const auth = Buffer.from(`${secret.AMPLITUDE_API_KEY}:${secret.AMPLITUDE_API_SECRET}`).toString('base64');
        // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');     
        const response = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            responseType: 'arraybuffer',
        })
        const events: any[] = [];
        if (!!response.data) {
            const zip = new AdmZip(response.data);
            zip.getEntries().forEach(entry => {
                const gzBuffer = entry.getData();
                const decompressedBuffer = zlib.gunzipSync(gzBuffer);
                const content = decompressedBuffer.toString('utf8');
                const lines = content.split('\n');
                console.info("getUserMatrixByUserIdlines", lines);
                lines.forEach(line => {
                    if (line.trim()) {
                        const eventObj = JSON.parse(line);
                        if (!!userId) {
                            if (eventObj.user_id === userId) {
                                events.push(eventObj.event_type);
                            }
                        } else {
                            events.push(eventObj.event_type);
                        }
                    }
                });
            });
        }
        // Count top event types
        const eventCountMap = events.reduce((acc: { [key: string]: number }, eventType: string) => {
            acc[eventType] = (acc[eventType] || 0) + 1;
            return acc;
        }, {});
        const topEvents = Object.entries(eventCountMap)
            .sort(([, a]: any, [, b]: any) => b - a)
            .map(([event_type, count]: any) => ({ event_type, count }))
            .slice(0, 10);
        return { data: topEvents, message: "user event fetch successfully", success: true };
    } catch (error) {
        console.error("getUserMatrixByUserId:error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "get_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { data: [], message: "user event fetch failed", success: false };
    }
};
export const getUserProfileData = async (userId: string, username: string) => {
    try {
        const amplitudeEndpoint = process.env.AMPLITUDE_ENDPOINT!;
        const url = `${amplitudeEndpoint}/usersearch?user=${userId}`;
        const secret = await getAppSecrets();
        const auth = Buffer.from(`${secret.AMPLITUDE_API_KEY}:${secret.AMPLITUDE_API_SECRET}`).toString('base64');
        // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');     
        const userRearshResponse = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            responseType: 'json',
        })
        console.info("getSearchUser:response", JSON.stringify(userRearshResponse.data));
        if (userRearshResponse.data.type == 'match_user_or_device_id' && userRearshResponse.data.matches.length > 0) {
            const amplitude_id = userRearshResponse.data.matches[0].amplitude_id;
            const url = `${amplitudeEndpoint}/useractivity?user=${amplitude_id}&limit=250`;

            const secret = await getAppSecrets();
            const auth = Buffer.from(`${secret.AMPLITUDE_API_KEY}:${secret.AMPLITUDE_API_SECRET}`).toString('base64');
            // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');     
            const userActivityResponse = await axios.get(url, {
                headers: { 'Authorization': `Basic ${auth}` },
            })
            return userActivityResponse.data.events;
        }
        return [];
    } catch (error: any) {
        console.error("getUserProfileData:error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "get_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustoxmLog(customLogData);
        return [];
    }
};

export const getDashbboardAPI = async (username: string) => {
    try {
        const amplitudeEndpoint = process.env.AMPLITUDE_ENDPOINT!;
        const url = `${amplitudeEndpoint}/events`;
        const secret = await getAppSecrets();
        const auth = Buffer.from(`${secret.AMPLITUDE_API_KEY}:${secret.AMPLITUDE_API_SECRET}`).toString('base64');
        // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');     
        const response = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            params: {
                event_type: '_all',   // Special value to get all events
                start: '20250909T00',
                end: '20250911T23',
            },
            responseType: 'json',
        })
        return response.data;
    } catch (error) {
        console.error("getDashbboardAPI:error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "get_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {};
    }
};
export const getEventList = async (username: string) => {
    try {
        const amplitudeEndpoint = process.env.AMPLITUDE_ENDPOINT!;
        const url = `${amplitudeEndpoint}/events/list`;
        const secret = await getAppSecrets();
        const auth = Buffer.from(`${secret.AMPLITUDE_API_KEY}:${secret.AMPLITUDE_API_SECRET}`).toString('base64');
        // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');     
        const response = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            responseType: 'json',
        })
        return response.data;
    } catch (error) {
        console.error("getEventList:error", error);
        return {};
    }
};
export const getRealTimeUser = async (username: string) => {
    try {
        const amplitudeEndpoint = process.env.AMPLITUDE_ENDPOINT!;
        const url = `${amplitudeEndpoint}/realtime`;
        const secret = await getAppSecrets();
        const auth = Buffer.from(`${secret.AMPLITUDE_API_KEY}:${secret.AMPLITUDE_API_SECRET}`).toString('base64');
        // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');     
        const response = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            responseType: 'json',
        })
        return response.data;
    } catch (error) {
        console.error("getRealTimeUser:error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "get_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {};
    }
};
export const getActiveEventList = async (username: string, start: string, end: string, event_type: string, m: string) => {
    try {
        const amplitudeEndpoint = process.env.AMPLITUDE_ENDPOINT!;
        const url = `${amplitudeEndpoint}/events/segmentation?e={"event_type":"${event_type}"}&start=${start}&end=${end}&m=${m}`;
        const secret = await getAppSecrets();
        const auth = Buffer.from(`${secret.AMPLITUDE_API_KEY}:${secret.AMPLITUDE_API_SECRET}`).toString('base64');
        // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');     
        const response = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            responseType: 'json',
        })
        return response.data.data;
    } catch (error) {
        console.error("getActiveEventList:error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "get_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {};
    }
}
export const getSearchUser = async (userId: string, username: string) => {
    try {
        const amplitudeEndpoint = process.env.AMPLITUDE_ENDPOINT!;
        const url = `${amplitudeEndpoint}/usersearch?user=${userId}`;
        const secret = await getAppSecrets();
        const auth = Buffer.from(`${secret.AMPLITUDE_API_KEY}:${secret.AMPLITUDE_API_SECRET}`).toString('base64');
        // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');     
        const response = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            responseType: 'json',
        })
        return response.data;
    } catch (error) {
        console.error("getSearchUser:error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "get_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {};
    }
}
export const getCurrentActiveUser = async (username: string, start: string, end: string) => {
    try {
        const amplitudeEndpoint = process.env.AMPLITUDE_ENDPOINT!;
        const url = `${amplitudeEndpoint}/users?start=${start}&end=${end}`;
        const secret = await getAppSecrets();
        const auth = Buffer.from(`${secret.AMPLITUDE_API_KEY}:${secret.AMPLITUDE_API_SECRET}`).toString('base64');
        // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');
        const response = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            responseType: 'json',
        })
        if (response.data.data) {
            const data = response.data.data;
            return data;
        } else {
            return [];
        }
    } catch (error) {
        console.error("getCurrentActiveUser:error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "get_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {};
    }
}

export const getAllSession = async (username: string, start: string, end: string, timeHistogramConfigBinTimeUnit: string,) => {
    try {
        const amplitudeEndpoint = process.env.AMPLITUDE_ENDPOINT!;
        let url = `${amplitudeEndpoint}/sessions/length?start=${start}&end=${end}`;
        if (timeHistogramConfigBinTimeUnit) {
            url += `&timeHistogramConfigBinTimeUnit=${timeHistogramConfigBinTimeUnit}`;
        }
        const secret = await getAppSecrets();
        const auth = Buffer.from(`${secret.AMPLITUDE_API_KEY}:${secret.AMPLITUDE_API_SECRET}`).toString('base64');
        // const auth = Buffer.from(`${process.env.AMPLITUDE_API_KEY}:${process.env.AMPLITUDE_API_SECRET}`).toString('base64');
        const response = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            responseType: 'json',
        })
        if (response.data.data) {
            const data = response.data.data;
            return data;
        } else {
            return [];
        }
    } catch (error) {
        console.error("getAllSession:error", error);
        const customLogData = {
            service_type: "UserMatrix",
            type: "get_user_matrix_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {};
    }
}
