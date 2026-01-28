interface IdentityClaims {
    sub: string;
    'cognito:groups'?: string[]; // optional, sometimes absent
    email_verified: boolean;
    iss: string;
    'cognito:username': string;
    origin_jti: string;
    aud: string;
    event_id: string;
    token_use: 'id' | 'access' | string;
    auth_time: number;
    name: string;
    'custom:enable_mfa': 'true' | 'false' | string;
    exp: number;
    iat: number;
    jti: string;
    email: string;
}

export interface CognitoIdentity {
    claims: IdentityClaims;
    defaultAuthStrategy: 'ALLOW' | 'DENY' | string;
    groups?: string[];
    issuer: string;
    sourceIp: string[];
    sub: string;
    username: string;
}