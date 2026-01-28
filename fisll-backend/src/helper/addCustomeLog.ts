// import { SendMessageCommand } from "@aws-sdk/client-sqs";
// import { SQSClient } from "@aws-sdk/client-sqs";
// import { appendToS3JsonFile } from ".";

export const addCustomLog = async (customLogData: any) => {
    console.log("addCustomLog", customLogData);
    // const client = new SQSClient({});
    // const CustomLogQueueUrl = process.env.CUSTOM_LOG_QUEUE_URL!;
    // try {
    //     const command = new SendMessageCommand({
    //         QueueUrl: CustomLogQueueUrl,
    //         MessageBody: JSON.stringify({
    //             username,
    //             data: customLogData,
    //         }),
    //     });
    //     await client.send(command);
    // } catch (error) {
    //     console.log("Error in addCustomLog", error);
    // }

    // try {
    //     const bucket = process.env.FISLL_ASSETS_BUCKET || "";
    //     const key = `user-logs/${username}.json`; // Unique key for the image
    //     await appendToS3JsonFile(bucket, key, "user_logs", customLogData);
    // } catch (error) {
    //     console.error("Error in addCustomLog", error);
    // }
}