// import AWS from 'aws-sdk';
// const cloudWatchLogs = new AWS.CloudWatchLogs();
import { CloudWatchLogsClient, CreateLogStreamCommand, PutLogEventsCommand } from "@aws-sdk/client-cloudwatch-logs";
const cloudWatchLogs = new CloudWatchLogsClient({ region: process.env.AWS_REGION! });

export async function addCustomLogToSpecificLogGroup(logs: [], username: string): Promise<boolean> {
    try {
        console.log("Log add api username", username)
        try {
            // await cloudWatchLogs.createLogStream({
            //     logGroupName: process.env.LOG_GROUP_NAME!,
            //     logStreamName: username,
            // }).promise();
            await cloudWatchLogs.send(new CreateLogStreamCommand({
                logGroupName: process.env.LOG_GROUP_NAME!,
                logStreamName: username,
            }));
        } catch (error) {
            console.error(`Error creating log stream for :`, error);
        }
        // await cloudWatchLogs.putLogEvents({
        //     logGroupName: process.env.LOG_GROUP_NAME!,
        //     logStreamName: username,
        //     logEvents: [
        //         {
        //             message: JSON.stringify(logs),
        //             timestamp: new Date().getTime(),
        //         },
        //     ],
        // }).promise();
        await cloudWatchLogs.send(new PutLogEventsCommand({
            logGroupName: process.env.LOG_GROUP_NAME!,
            logStreamName: username,
            logEvents: [
                {
                    message: JSON.stringify(logs),
                    timestamp: new Date().getTime(),
                },
            ],
        }));
        console.info(`Successfully stored in log group`, JSON.stringify(logs));
        return true;
    } catch (error: any) {
        console.error(`Error storing log group logs:`, error);
        return false
    }
}
