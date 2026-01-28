#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { UserServiceStack } from "../lib/user-service-stack";
import { AppSyncServiceStack } from "../lib/appsync-service-stack";
import { DynamoDBTableServiceStack } from "../lib/dynamo-table-stack";
import { TenantServiceStack } from "../lib/tenant-service-stack";
import { TenantUsersServiceStack } from "../lib/tenant-users-service";
// import { S3VideoPipelineStack } from "../lib/s3-video-pipeline-stack";
import 'dotenv/config';
import { ReelsStackService } from "../lib/reels-service-stack";
import { ChatUsersServiceStack } from "../lib/chat-users-service-stack";
import { RedisStack } from "../lib/cache-service-stack";
import { UserNotificationServiceStack } from "../lib/user-notification-service-stack";
import { CloudWatchLogServiceStack } from "../lib/cloudwatch-log-service";
import { SystemSettingsServiceStack } from "../lib/system-settings-service-stack";
import { GroupsStackService } from "../lib/groups-service-stack";
import { DynamoKmsStack } from "../lib/dynamo-kms-Stack";
import { SharedPackageLayerStack } from "../lib/shared-nodejs-layer";
import { NfcTagsStackService } from "../lib/nfctags-service-stack";
import { CoursesServiceStack } from "../lib/courses-service-stack";
import { PostgresTableServiceStack } from "../lib/postgres-table-stack";
// import { PostgresTableServiceStack } from "../lib/postgres-table-stack";


const app = new cdk.App();

const region = process.env.AWS_REGION || "us-east-1";
const account = process.env.AWS_ACCOUNT || "";
// Single Enviroment
const AWS_USER_POOL = process.env.AWS_USER_POOL || "";
const AWS_ENVIRONMENT = process.env.AWS_ENVIRONMENT || "dev";
const GRAPHQL_API = process.env.GRAPHQL_API || "";
const ADMIN_GRAPHQL_API = process.env.ADMIN_GRAPHQL_API || "";
const DB_CLUSTER_ENDPOINT = process.env.DB_CLUSTER_ENDPOINT || "";
const DB_CLUSTER_ID = process.env.DB_CLUSTER_ID || "";
const REDIS_HOST = process.env.REDIS_HOST || "";
const REDIS_PORT = process.env.REDIS_PORT || "";
const REDIS_SECURITY_GROUP_ID = process.env.REDIS_SECURITY_GROUP_ID || "";
const REDIS_VPC_ID = process.env.REDIS_VPC_ID || "";
const PROFILE_DOMAIN = process.env.PROFILE_DOMAIN || ""
const STREAMING_URL = process.env.STREAMING_URL || ""
// const STREAMING_REELS_DOMAIN = process.env.STREAMING_REELS_DOMAIN || ""
// const CF_PRIVATE_KEY_BASE64 = process.env.CF_PRIVATE_KEY_BASE64 || ""
const AGORA_APP_ID = process.env.AGORA_APP_ID!
const AGORA_APP_CERT = process.env.AGORA_APP_CERT!
const AGORA_ORG = process.env.AGORA_ORG!
const AGORA_APP = process.env.AGORA_APP!

// Google Credentials
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID
const GOOGLE_CLIENT_SECREAT = process.env.GOOGLE_CLIENT_SECREAT

// APPLE Credentials
const APPLE_CLIENT_ID = process.env.APPLE_CLIENT_ID
const APPLE_TEAM_ID = process.env.APPLE_TEAM_ID
const APPLE_KEY_ID = process.env.APPLE_KEY_ID
const APPLE_PRIVATE_KEY = process.env.APPLE_PRIVATE_KEY

const FIREBASE_DEVICE_TOKEN = process.env.FIREBASE_DEVICE_TOKEN || "";

const FIREBASE_PRIVATE_KEY_ID = process.env.FIREBASE_PRIVATE_KEY_ID || "";
const FIREBASE_PRIVATE_KEY = process.env.FIREBASE_PRIVATE_KEY || "";
const FIREBASE_CLIENT_EMAIL = process.env.FIREBASE_CLIENT_EMAIL || "";
const FIREBASE_CLIENT_ID = process.env.FIREBASE_CLIENT_ID || "";

const BRANCH_KEY = process.env.BRANCH_KEY || "";
const BRANCH_SECRET = process.env.BRANCH_SECRET || "";
const BRANCH_APP_ID = process.env.BRANCH_APP_ID || "";

// DeepLink Preview
const DEEP_LINK_PREVIEW_URL = process.env.DEEP_LINK_PREVIEW_URL || "";
const AMPLITUDE_API_KEY = process.env.AMPLITUDE_API_KEY || ""
const AMPLITUDE_API_SECRET = process.env.AMPLITUDE_API_SECRET || ""

const appSyncServiceStack = new AppSyncServiceStack(app, `${AWS_ENVIRONMENT}-app-sync-stack`, {
    Environment: `${AWS_ENVIRONMENT}`,
    userPool: AWS_USER_POOL,
    env: { account: account, region: region },
});
cdk.Tags.of(appSyncServiceStack).add("environment", `${AWS_ENVIRONMENT}`);

const kmsStack = new DynamoKmsStack(app, `${AWS_ENVIRONMENT}-dynamo-kms`, {
    envName: `${AWS_ENVIRONMENT}`,
    env: { account: account, region: region },
});
cdk.Tags.of(kmsStack).add("environment", `${AWS_ENVIRONMENT}`);

// const videoSyncServiceStack = new S3VideoPipelineStack(app, `${AWS_ENVIRONMENT_DEV}-video-stack`, {
//     env: { account: account, region: region },
// });
// cdk.Tags.of(videoSyncServiceStack).add("environment", `${AWS_ENVIRONMENT_DEV}`);

// const devDynamoDBTableServiceStack = new DynamoDBTableServiceStack(app, `${AWS_ENVIRONMENT}-dynamo-table-stack`, {
//     Environment: `${AWS_ENVIRONMENT}`,
//     dynamoKey: kmsStack.dynamoKey,
//     env: { account: account, region: region },
// },
// );
// cdk.Tags.of(devDynamoDBTableServiceStack).add("environment", `${AWS_ENVIRONMENT}`);

// const devNewUserServiceStack = new UserServiceStack(app, `${AWS_ENVIRONMENT}-user-service-stack`, {
//     Environment: AWS_ENVIRONMENT,
//     userPoolId: AWS_USER_POOL,
//     GoogleClient: GOOGLE_CLIENT_ID,
//     Google_Secreat: GOOGLE_CLIENT_SECREAT,
//     AppleClient: APPLE_CLIENT_ID,
//     AppleTeamId: APPLE_TEAM_ID,
//     AppleKeyId: APPLE_KEY_ID,
//     ApplePrivateKey: APPLE_PRIVATE_KEY,
//     clusterId: DB_CLUSTER_ID,
//     vpcId: REDIS_VPC_ID,
//     redisSGId: REDIS_SECURITY_GROUP_ID,
//     dynamoKey: kmsStack.dynamoKey,
//     env: { account: account, region: region },
// });
// devNewUserServiceStack.addDependency(appSyncServiceStack);
// cdk.Tags.of(devNewUserServiceStack).add("environment", AWS_ENVIRONMENT);


// const devNewCacheQa = new RedisStack(app, `${AWS_ENVIRONMENT}-redis-cache`, {
//     Environment: `${AWS_ENVIRONMENT}`,
//     vpcId: REDIS_VPC_ID,
//     redisSGId: REDIS_SECURITY_GROUP_ID,
//     env: { account: account, region: region },
// });
// devNewCacheQa.addDependency(appSyncServiceStack);
// cdk.Tags.of(devNewCacheQa).add("environment", `${AWS_ENVIRONMENT}`);
//
// const devNewTenantSyncServiceStack = new TenantServiceStack(app, `${AWS_ENVIRONMENT}-tenant`, {
//     Environment: `${AWS_ENVIRONMENT}`,
//     userPool: AWS_USER_POOL,
//     TenantApi: GRAPHQL_API,
//     ADMIN_GRAPHQL_API: ADMIN_GRAPHQL_API,
//     // clusterEndpoint: DB_CLUSTER_ENDPOINT,
//     clusterId: DB_CLUSTER_ID,
//     profileDomain: PROFILE_DOMAIN,
//     vpcId: REDIS_VPC_ID,
//     redisSGId: REDIS_SECURITY_GROUP_ID,
//     env: { account: account, region: region },
// });
// devNewTenantSyncServiceStack.addDependency(appSyncServiceStack);
// cdk.Tags.of(devNewTenantSyncServiceStack).add("environment", `${AWS_ENVIRONMENT}`);
// //

const devNewtenantUsersServiceStack = new TenantUsersServiceStack(app, `${AWS_ENVIRONMENT}-user`, {
    Environment: `${AWS_ENVIRONMENT}`,
    userPool: AWS_USER_POOL,
    TenantApi: GRAPHQL_API,
    ADMIN_GRAPHQL_API: ADMIN_GRAPHQL_API,
    clusterId: DB_CLUSTER_ID,
    // branch_key: BRANCH_KEY,
    // branch_secret: BRANCH_SECRET,
    deepLinkPreviewUrl: DEEP_LINK_PREVIEW_URL,
    profileDomain: PROFILE_DOMAIN,
    dynamoKey: kmsStack.dynamoKey,
    env: { account: account, region: region },
    vpcId: REDIS_VPC_ID,
    redisSGId: REDIS_SECURITY_GROUP_ID
});
devNewtenantUsersServiceStack.addDependency(appSyncServiceStack);
cdk.Tags.of(devNewtenantUsersServiceStack).add("environment", `${AWS_ENVIRONMENT}`);


const devNewReelsServiceStack = new ReelsStackService(app, `${AWS_ENVIRONMENT}-reels`, {
    Environment: `${AWS_ENVIRONMENT}`,
    userPool: AWS_USER_POOL,
    graphqlApiId: GRAPHQL_API,
    ADMIN_GRAPHQL_API: ADMIN_GRAPHQL_API,
    clusterId: DB_CLUSTER_ID,
    redisHost: REDIS_HOST,
    redisPort: REDIS_PORT,
    vpcId: REDIS_VPC_ID,
    redisSGId: REDIS_SECURITY_GROUP_ID,
    deepLinkPreviewUrl: DEEP_LINK_PREVIEW_URL,
    profileDomain: PROFILE_DOMAIN,
    dynamoKey: kmsStack.dynamoKey,
    streamingURL: STREAMING_URL,
    env: { account: account, region: region },
}
);
devNewReelsServiceStack.addDependency(appSyncServiceStack);
cdk.Tags.of(devNewReelsServiceStack).add("environment", `${AWS_ENVIRONMENT}`);


// const devNewChatUsersStackService = new ChatUsersServiceStack(app, `${AWS_ENVIRONMENT}-chat-users`, {
//     Environment: `${AWS_ENVIRONMENT}`,
//     userPool: AWS_USER_POOL,
//     graphqlApiId: GRAPHQL_API,
//     ADMIN_GRAPHQL_API: ADMIN_GRAPHQL_API,
//     clusterId: DB_CLUSTER_ID,
//     dynamoKey: kmsStack.dynamoKey,
//     profileDomain: PROFILE_DOMAIN,
//     vpcId: REDIS_VPC_ID,
//     redisSGId: REDIS_SECURITY_GROUP_ID,
//     env: { account: account, region: region },
// }
// );
// devNewChatUsersStackService.addDependency(appSyncServiceStack);
// cdk.Tags.of(devNewChatUsersStackService).add("environment", `${AWS_ENVIRONMENT}`);

// const devNewCoursesStackService = new CoursesServiceStack(app, `${AWS_ENVIRONMENT}-courses`, {
//     Environment: `${AWS_ENVIRONMENT}`,
//     userPool: AWS_USER_POOL,
//     graphqlApiId: GRAPHQL_API,
//     ADMIN_GRAPHQL_API: ADMIN_GRAPHQL_API,
//     clusterId: DB_CLUSTER_ID,
//     deepLinkPreviewUrl: DEEP_LINK_PREVIEW_URL,
//     profileDomain: PROFILE_DOMAIN,
//     streamingURL: STREAMING_URL,
//     dynamoKey: kmsStack.dynamoKey,
//     vpcId: REDIS_VPC_ID,
//     redisSGId: REDIS_SECURITY_GROUP_ID,
//     env: { account: account, region: region },
// });
// devNewCoursesStackService.addDependency(appSyncServiceStack);
// cdk.Tags.of(devNewCoursesStackService).add("environment", `${AWS_ENVIRONMENT}`);
//
const devNewUserNotificationServiceStack = new UserNotificationServiceStack(app, `${AWS_ENVIRONMENT}-user-notification`, {
    Environment: `${AWS_ENVIRONMENT}`,
    userPool: AWS_USER_POOL,
    graphqlApiId: GRAPHQL_API,
    ADMIN_GRAPHQL_API: ADMIN_GRAPHQL_API,
    clusterId: DB_CLUSTER_ID,
    dynamoKey: kmsStack.dynamoKey,
    vpcId: REDIS_VPC_ID,
    redisSGId: REDIS_SECURITY_GROUP_ID,
    env: { account: account, region: region },
});
devNewUserNotificationServiceStack.addDependency(appSyncServiceStack);
cdk.Tags.of(devNewUserNotificationServiceStack).add("environment", `${AWS_ENVIRONMENT}`);

// const devnewCloudWatchLogServiceStack = new CloudWatchLogServiceStack(app, `${AWS_ENVIRONMENT}-cloud-watch`, {
//     userPool: AWS_USER_POOL,
//     Environment: `${AWS_ENVIRONMENT}`,    
//     env: { account: account, region: region },
// })
// cdk.Tags.of(devnewCloudWatchLogServiceStack).add("environment", `${AWS_ENVIRONMENT}`);

// const devNewSystemSettingsServiceStack = new SystemSettingsServiceStack(app, `${AWS_ENVIRONMENT}-system-settings`, {
//     Environment: `${AWS_ENVIRONMENT}`,
//     // clusterEndpoint: DB_CLUSTER_ENDPOINT,
//     clusterId: DB_CLUSTER_ID,
//     graphqlApiId: GRAPHQL_API,
//     ADMIN_GRAPHQL_API: ADMIN_GRAPHQL_API,
//     profileDomain: PROFILE_DOMAIN,
//     streamingURL: STREAMING_URL,
//     userPool: AWS_USER_POOL,
//     dynamoKey: kmsStack.dynamoKey,
//     vpcId: REDIS_VPC_ID,
//     redisSGId: REDIS_SECURITY_GROUP_ID,
//     env: { account: account, region: region },
// });
// devNewSystemSettingsServiceStack.addDependency(appSyncServiceStack);
// cdk.Tags.of(devNewSystemSettingsServiceStack).add("environment", `${AWS_ENVIRONMENT}`);
//
// const devNewGroupsServiceStack = new GroupsStackService(app, `${AWS_ENVIRONMENT}-groups`, {
//     Environment: `${AWS_ENVIRONMENT}`,
//     graphqlApiId: GRAPHQL_API,
//     ADMIN_GRAPHQL_API: ADMIN_GRAPHQL_API,
//     clusterId: DB_CLUSTER_ID,
//     redisHost: REDIS_HOST,
//     redisPort: REDIS_PORT,
//     vpcId: REDIS_VPC_ID,
//     redisSGId: REDIS_SECURITY_GROUP_ID,
//     deepLinkPreviewUrl: DEEP_LINK_PREVIEW_URL,
//     profileDomain: PROFILE_DOMAIN,
//     streamingUrl: STREAMING_URL,
//     userPool: AWS_USER_POOL,
//     env: { account: account, region: region },
// });
// devNewGroupsServiceStack.addDependency(appSyncServiceStack);
// cdk.Tags.of(devNewGroupsServiceStack).add("environment", `${AWS_ENVIRONMENT}`);
//
// const devNewNFCTagServiceStack = new NfcTagsStackService(app, `${AWS_ENVIRONMENT}-nfc-tag`, {
//     Environment: `${AWS_ENVIRONMENT}`,
//     clusterId: DB_CLUSTER_ID,
//     graphqlApiId: GRAPHQL_API,
//     ADMIN_GRAPHQL_API: ADMIN_GRAPHQL_API,
//     deepLinkPreviewUrl: DEEP_LINK_PREVIEW_URL,
//     streamingURL: STREAMING_URL,
//     profileDomain: PROFILE_DOMAIN,
//     vpcId: REDIS_VPC_ID,
//     redisSGId: REDIS_SECURITY_GROUP_ID,
//     env: { account: account, region: region },
// });
// devNewNFCTagServiceStack.addDependency(appSyncServiceStack);
// cdk.Tags.of(devNewNFCTagServiceStack).add("environment", `${AWS_ENVIRONMENT}`);

const postgresTableServiceStack = new PostgresTableServiceStack(app, `${AWS_ENVIRONMENT}-postgres-table-stack`, {
    Environment: `${AWS_ENVIRONMENT}`,
    userPool: AWS_USER_POOL,
    graphqlApiId: GRAPHQL_API,
    clusterEndpoint: DB_CLUSTER_ENDPOINT,
    clusterId: DB_CLUSTER_ID,
    env: { account: account, region: region },
},);

cdk.Tags.of(postgresTableServiceStack).add("environment", `${AWS_ENVIRONMENT}`);

//
// const sharedPackageLayer = new SharedPackageLayerStack(app, `${AWS_ENVIRONMENT}-shared-package-layer`, {
//     environment: `${AWS_ENVIRONMENT}`,
//     env: { account: account, region: region },
// });
// sharedPackageLayer.addDependency(appSyncServiceStack);
// sharedPackageLayer.addDependency(devNewCoursesStackService);
// sharedPackageLayer.addDependency(devNewTenantSyncServiceStack);
// sharedPackageLayer.addDependency(devNewtenantUsersServiceStack);
// sharedPackageLayer.addDependency(devNewGroupsServiceStack);
// sharedPackageLayer.addDependency(devNewSystemSettingsServiceStack);
// sharedPackageLayer.addDependency(devNewReelsServiceStack);
// sharedPackageLayer.addDependency(devNewChatUsersStackService);
// sharedPackageLayer.addDependency(devNewNFCTagServiceStack);
// sharedPackageLayer.addDependency(devNewUserNotificationServiceStack);
// sharedPackageLayer.addDependency(postgresTableServiceStack);
// cdk.Tags.of(sharedPackageLayer).add("environment", `${AWS_ENVIRONMENT}`);


app.synth();
