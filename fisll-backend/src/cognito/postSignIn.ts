
import { SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
const sqs = new SQSClient({});

exports.handler = async (event: any, context: any, callback: any) => {
    console.info(`EVENTEVENTEVENTEVENTEVENT ==>`, event);
    try {

        if (event.triggerSource === "PostAuthentication_Authentication") {
            console.log("event.triggerSource === PostAuthentication_Authentication");
            // 🔹 SQS ko async fire karo (await nahi)
            const sqsResponse = await sqs.send(
                new SendMessageCommand({
                    QueueUrl: process.env.LOGIN_EVENT_QUEUE!,
                    MessageBody: JSON.stringify({
                        username: event.userName,
                        clientType: event.request?.clientMetadata?.clientType || "",
                        time: new Date().toISOString(),
                    }),
                })
            ).catch(err => {
                console.error("SQS send failed", err);
            });
            console.log("sqsResponse********^^^^^^^^^^", sqsResponse);

            // 🔹 Cognito ko turant response do
            return event;
        }

        return event;

    }
    catch (error) {
        console.error('Error in postSignIn ===>', error);
        return callback(error, null);
    }
};




// if (event.triggerSource === "PostAuthentication_Authentication") {
//     // const sequelize = await getSequelize();
//     // initDb(sequelize);
//     // Perform actions specific to user login
//     console.info(`EVENTEVENTEVENTEVENTEVENT ==>`, event);
//     console.info(
//         `EMAILEMAILEMAILEMAILEMAIL ==>`,
//         event.request.userAttributes.email
//     );


//     // triggerUserLoginEvent(event).catch(err =>
//     //     console.error("Async login handler error", err)
//     // );
//     // const username = event?.userName;
//     // const clientType = event.request?.clientMetadata?.clientType || "";
//     // const tableName = process.env.USER_LOG_ACTIVITY_TABLE;

//     // const user = await Users.findOne({ where: { username: username } });

//     // const userId = user?.toJSON();
//     // // console.log('userDatagagaggs', JSON.stringify(user), userId, tableName);
//     // const userInfo = { type: "login", clientType: clientType, created_at: new Date().toISOString() }

//     // if (tableName && userId?.id) {
//     //     await storeUserLogActivity(userId?.id, "last_login", userInfo, tableName)
//     // }
//     // const fileExists = await checkFileExists(bucket, key);
//     // const datakey = "last_login";
//     // if (!fileExists) {
//     //     const params = {
//     //         Bucket: bucket,
//     //         Key: key,
//     //         Body: JSON.stringify({}),
//     //         ContentType: `application/json`, // Set the content type based on file type
//     //     };
//     //     const data = await s3.send(new PutObjectCommand(params));
//     //     await appendToS3JsonFile(bucket, key, datakey, userInfo);
//     //     console.info("File uploaded to:", data);
//     // } else {
//     //     await appendToS3JsonFile(bucket, key, datakey, userInfo);
//     // }

//     // const updateLastLogin = await Users.update({last_login:new Date().toISOString()}, { where: { id: username } });

//     // const users: any = {
//     //     UserPoolId: process.env.USER_POOL,
//     //     Username: event.userName,
//     //     UserAttributes: [
//     //         {
//     //             Name: "custom:lastLogin",
//     //             Value: new Date().toISOString(),
//     //         },
//     //     ],
//     // };
//     // await cognitoIdp.AdminUpdateUserAttributes(users).promise();
//     // console.info(`UserUserUserUser ==> ${username} logged in.`);
//     // return callback(null, event);
//     return event;
// }
// await sqs.send(new SendMessageCommand({
//     QueueUrl: process.env.LOGIN_EVENT_QUEUE!,
//     MessageBody: JSON.stringify({
//         username: event.userName,
//         clientType: event.request?.clientMetadata?.clientType || "",
//         time: new Date().toISOString(),
//     }),
// }));

// return event;



