import { addCustomLogToSpecificLogGroup } from "./addCustomLog";

export const handler = async (event: any): Promise<void> => {
    try {
        console.info("CloudWatch Log Worker Called Event", JSON.stringify(event));
        for (const record of event.Records) {
            try {
                const data = record?.body ? JSON.parse(record.body) : {};
                const username = data?.username || "custom-logs";
                console.info("CloudWatch Log Worker Called", data);
                await addCustomLogToSpecificLogGroup(data?.data, username);
            } catch (error) {
                console.info("Error in handler:", error);
            }
        }    
    } catch (error) {
        console.error('Error processing CloudWatch logs:', error);
    }
}

