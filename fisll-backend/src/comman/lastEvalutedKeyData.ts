import { DynamoDBClient, ScanCommand } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({ region: process.env.AWS_REGION! });
const docClient = DynamoDBDocumentClient.from(client);
const getRecordLastEvaluatedKey = async (params: any) => {
    let itemscount: any = [];
    let itemsExclusiveStartKeyc: any = null;
    do {
        // const scanResult = await docClient.scan(params).promise();
        const scanResult = await docClient.send(new ScanCommand(params));
        itemscount = itemscount.concat(scanResult.Items);
        itemsExclusiveStartKeyc = scanResult.LastEvaluatedKey || null;
        if (scanResult.LastEvaluatedKey !== undefined) {
            params.ExclusiveStartKey = scanResult.LastEvaluatedKey;
        }
    } while (itemsExclusiveStartKeyc !== null);
    return itemscount;
};
export default getRecordLastEvaluatedKey
