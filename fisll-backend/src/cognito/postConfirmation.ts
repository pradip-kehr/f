import { ChatTokenBuilder } from "agora-token";
import axios from "axios";
import { getAppSecrets } from "../comman/secrets";
import { CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";
import { AdminAddUserToGroupCommand } from "@aws-sdk/client-cognito-identity-provider";
const cognito = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION! });

exports.handler = async (event: any, context: any, callback: any) => {
    console.info(`PostConfirmation Logs ==>`, event);
    if (event.triggerSource === 'PostConfirmation_ConfirmSignUp') {
        const secret = await getAppSecrets();
        const AGORA_APP = secret.AGORA_APP || "";
        const AGORA_ORG = secret.AGORA_ORG || "";
        // const AGORA_ORG = process.env.AGORA_ORG || "";
        // const AGORA_APP = process.env.AGORA_APP || "";
        const token = await generateToken();
        console.info("token", token);
        const password = "123456";
        const username = event.userName;
        if (username) {
            const groupName = "user";
            const params = {
                UserPoolId: process.env.USER_POOL!,
                Username: username,
                GroupName: groupName
            };
            try {
                await cognito.send(new AdminAddUserToGroupCommand(params));
                console.info(`Added ${username} to ${groupName}`);
            } catch (err: any) {
                if (err.name === "ResourceConflictException") {
                    console.warn(`User ${username} already in group`);
                } else {
                    console.error(`Failed for ${username}`, err);
                }
            }
            const cleaned = username.replace(/-/g, "");
            await axios.post(
                `https://a41.chat.agora.io/${AGORA_ORG}/${AGORA_APP}/users`,
                { username: cleaned, password },
                { headers: { Authorization: `Bearer ${token}` } }
            ).then((res) => {
                console.info("User Added in Agora", JSON.stringify(res.data));
            }).catch((err) => {
                console.error("User Added in Agora Error", err);
            });
        }
        return callback(null, event);
    }
    return callback(null, event);
}

const generateToken = async () => {
    try {
        // const APP_ID = process.env.AGORA_APP_ID || "";
        // const APP_CERT = process.env.AGORA_APP_CERT || "";
        const secret = await getAppSecrets();
        const APP_ID = secret.AGORA_APP_ID || "";
        const APP_CERT = secret.AGORA_APP_CERT || "";
        console.info("APP_ID", APP_ID);
        console.info("APP_CERT", APP_CERT);
        const token = ChatTokenBuilder.buildAppToken(
            APP_ID,
            APP_CERT,
            3600,
        );
        console.info("token generateToken", token);
        return token;
    } catch (error) {
        console.error("generateToken error", error);
        return "";
    }
}

