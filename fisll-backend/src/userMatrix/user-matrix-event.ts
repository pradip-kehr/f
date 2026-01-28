import AdmZip from "adm-zip";
import zlib from 'zlib';
import axios from "axios";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { BatchWriteCommand } from "@aws-sdk/lib-dynamodb";
import { getAppSecrets } from "../comman/secrets";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {};
    source?: string;
    identity: {
        username: string;
    };
};
exports.handler = async (event: AppSyncEvent) => {
    console.info("getUserMatrixFromAmplitude event", event);
    const sequelize = await getSequelize();
    initDb(sequelize);
    const tableName = process.env.USER_AMPLITUDE_EVENT_TABLE!;
    const amplitudeEndpoint = process.env.AMPLITUDE_ENDPOINT!;
    // const amplitudeApiKey = process.env.AMPLITUDE_API_KEY!;
    // const amplitudeApiSecret = process.env.AMPLITUDE_API_SECRET!;
    const secret = await getAppSecrets();
    const amplitudeApiKey = secret.AMPLITUDE_API_KEY!;
    const amplitudeApiSecret = secret.AMPLITUDE_API_SECRET!;
    const now = new Date();
    const start = new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString(); // last 6 hour
    const end = now.toISOString();
    const startString = start.replace(/-/g, '').slice(0, 11);
    const endString = end.replace(/-/g, '').slice(0, 11);
    const url = `${amplitudeEndpoint}/export?start=${startString}&end=${endString}`;
    const auth = Buffer.from(`${amplitudeApiKey}:${amplitudeApiSecret}`).toString('base64');
    try {
        const response = await axios.get(url, {
            headers: { 'Authorization': `Basic ${auth}` },
            responseType: 'arraybuffer',
        })
        if (!response.data) {
            return {
                data: [],
                message: "User Matrix fetch failed",
                success: false,
            };
        }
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
                        let eventObject = {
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
                            version_name: eventObj.version_name,
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                        }
                        events.push(eventObject);
                    }
                });
            });
        }

        if (events && events.length > 0) {
            // 4. Batch in chunks of 25 (DynamoDB limit)
            const chunks: (typeof events)[] = [];
            for (let i = 0; i < events.length; i += 25) {
                chunks.push(events.slice(i, i + 25));
            }
            // 5. Execute batch writes
            for (const chunk of chunks) {
                const requestItems = chunk.map((item) => ({
                    PutRequest: { Item: item },
                }));
                await ddbDocClient.send(
                    new BatchWriteCommand({
                        RequestItems: {
                            [tableName]: requestItems,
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
        console.error("getUserMatrixFromAmplitude Error", error);
        return {
            message: "There was some problem while adding User Matrix.",
            success: false,
        };
    }
}
