import { SecretsManagerClient, GetSecretValueCommand, } from '@aws-sdk/client-secrets-manager';
import { initPIIKey } from '../helper/pii-crypto';

type AppSecrets = {
    AWS_ACCOUNT: string;
    AWS_REGION: string;
    GRAPHQL_API: string;
    DB_CLUSTER_ENDPOINT: string;
    DB_CLUSTER_ID: string;
    BRANCH_KEY: string;
    BRANCH_SECRET: string;
    BRANCH_APP_ID: string;
    AGORA_APP_ID: string;
    AGORA_APP_CERT: string;
    AGORA_ORG: string;
    AGORA_APP: string;
    GOOGLE_CLIENT_ID: string;
    GOOGLE_CLIENT_SECREAT: string;
    APPLE_CLIENT_ID: string;
    APPLE_TEAM_ID: string;
    APPLE_KEY_ID: string;
    APPLE_PRIVATE_KEY: string;
    DB_PORT: string;
    DB_NAME: string;
    DB_USER: string;
    DB_CLUSTER_ARN: string;
    DB_SECRET_ARN: string;
    FIREBASE_DEVICE_TOKEN: string;
    FIREBASE_PRIVATE_KEY_ID: string;
    FIREBASE_PRIVATE_KEY: string;
    FIREBASE_CLIENT_EMAIL: string;
    FIREBASE_CLIENT_ID: string;
    AMPLITUDE_API_KEY: string;
    AMPLITUDE_API_SECRET: string;
    PII_SECRET_KEY: string;
};

const client = new SecretsManagerClient({});

let cachedSecrets: AppSecrets | null = null;

export const getAppSecrets = async (): Promise<AppSecrets> => {
    if (cachedSecrets) {
        console.info('Using cached secrets');
        return cachedSecrets;
    }

    const secretName = process.env.APP_SECRET_NAME;
    if (!secretName) {
        throw new Error('APP_SECRET_NAME is not set');
    }
    console.info(secretName, 'Fetching secretName');

    const response = await client.send(
        new GetSecretValueCommand({
            SecretId: secretName,
        })
    );
    console.info(response, 'Fetching response secretName');

    if (!response.SecretString) {
        throw new Error('SecretString is empty');
    }

    cachedSecrets = JSON.parse(response.SecretString) as AppSecrets;
    cachedSecrets.FIREBASE_PRIVATE_KEY = normalizePrivateKey(cachedSecrets.FIREBASE_PRIVATE_KEY);
    initPIIKey(cachedSecrets.PII_SECRET_KEY);
    return cachedSecrets;
};


export function normalizePrivateKey(key: string): string {
    return key.replace(/\\n/g, '\n')
}
