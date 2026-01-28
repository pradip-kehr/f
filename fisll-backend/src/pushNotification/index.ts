import firebase from "firebase-admin";
import { getAppSecrets } from "../comman/secrets";
// get FIREBASE Credentials
let firebaseApp: firebase.app.App;
export const sendNotification = async (data: any) => {
    if (!firebase.apps.length) {
        const secret = await getAppSecrets();
        const private_key_id = secret.FIREBASE_PRIVATE_KEY_ID;
        const private_key = secret.FIREBASE_PRIVATE_KEY;
        const client_email = secret.FIREBASE_CLIENT_EMAIL;
        const client_id = secret.FIREBASE_CLIENT_ID;
        // const private_key_id = process.env.FIREBASE_PRIVATE_KEY_ID;
        // const private_key = process.env.FIREBASE_PRIVATE_KEY;
        // const client_email = process.env.FIREBASE_CLIENT_EMAIL;
        // const client_id = process.env.FIREBASE_CLIENT_ID;
        const credentials: any = {
            type: "service_account",
            project_id: "fisll-462405",
            private_key_id: private_key_id!,
            private_key: private_key!,
            client_email: client_email!,
            client_id: client_id!,
            auth_uri: "https://accounts.google.com/o/oauth2/auth",
            token_uri: "https://oauth2.googleapis.com/token",
            auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
            client_x509_cert_url: "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40fisll-462405.iam.gserviceaccount.com",
            universe_domain: "googleapis.com"
        }
        firebaseApp = firebase.initializeApp({
            credential: firebase.credential.cert(credentials),
        });
    } else {
        firebaseApp = firebase.app();
    }
    try {
        const message: firebase.messaging.Message = {
            token: data?.firebaseToken,
            notification: {
                title: data.title || 'Default Title',
                body: data.body || 'Default Message'
            },
            data: data.extra || {}, // Optional custom data payload
            android: {
                priority: 'high', // Set high priority for Android
                ttl: 3600 * 24 // Message TTL (time to live) in seconds (1 day)
            },
            apns: {
                headers: {
                    'apns-priority': '10' // High priority for iOS
                }
            }
        };

        await firebaseApp.messaging().send(message);
        console.info('Successfully sent message:');
        return true
    } catch (err) {
        console.error("Error sendNotification ==>", err)
        return err
    }
}
export const sendMutipleNotification = async (data: { firebaseToken: string[], title: string, body: string, extra: any }) => {
    console.info("sendMutipleNotification", data);
    if (!firebase.apps.length) {
        const secret = await getAppSecrets();
        console.info("secret", secret);
        const private_key_id = secret.FIREBASE_PRIVATE_KEY_ID;
        const private_key = secret.FIREBASE_PRIVATE_KEY;
        const client_email = secret.FIREBASE_CLIENT_EMAIL;
        const client_id = secret.FIREBASE_CLIENT_ID;
        // const private_key_id = process.env.FIREBASE_PRIVATE_KEY_ID;
        // const private_key = process.env.FIREBASE_PRIVATE_KEY;
        // const client_email = process.env.FIREBASE_CLIENT_EMAIL;
        // const client_id = process.env.FIREBASE_CLIENT_ID;
        const credentials: any = {
            type: "service_account",
            project_id: "fisll-462405",
            private_key_id: private_key_id!,
            private_key: private_key!,
            client_email: client_email!,
            client_id: client_id!,
            auth_uri: "https://accounts.google.com/o/oauth2/auth",
            token_uri: "https://oauth2.googleapis.com/token",
            auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
            client_x509_cert_url: "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40fisll-462405.iam.gserviceaccount.com",
            universe_domain: "googleapis.com"
        }
        firebaseApp = firebase.initializeApp({
            credential: firebase.credential.cert(credentials),
        });
    } else {
        firebaseApp = firebase.app();
    }
    try {
        const message: firebase.messaging.MulticastMessage = {
            tokens: data?.firebaseToken,
            notification: {
                title: data.title || 'FISLL',
                body: data.body || 'Notification from FISLL'
            },
            data: data.extra || {},
            android: {
                priority: 'high',
                ttl: 3600 * 24,
                notification: {
                    channelId: "alerts",
                    priority: "high"
                }
            },
            apns: {
                headers: {
                    'apns-priority': '10'
                }
            }
        };

        let response = await firebaseApp.messaging().sendEachForMulticast(message);
        console.info("sendMutipleNotification response", response);
        return true
    } catch (err) {
        console.error("sendMutipleNotification Error ==>", err)
        return err
    }
}
