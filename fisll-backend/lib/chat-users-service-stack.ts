import { Stack, Duration, StackProps, } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { LayerVersion, Runtime, Tracing } from 'aws-cdk-lib/aws-lambda';
import { Effect, ManagedPolicy, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from 'aws-cdk-lib/aws-events';
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets';
import { GraphqlApi } from 'aws-cdk-lib/aws-appsync';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { StringParameter } from 'aws-cdk-lib/aws-ssm';
import { Queue } from 'aws-cdk-lib/aws-sqs';
import { Table } from 'aws-cdk-lib/aws-dynamodb';
import { Key } from 'aws-cdk-lib/aws-kms';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import { SecurityGroup, Vpc } from 'aws-cdk-lib/aws-ec2';
import { createFriendMetaLambda } from '../src/lambdas/friend_meta.lambda';
import { Bucket } from 'aws-cdk-lib/aws-s3';

export interface ServiceStackProps extends StackProps {
    userPool: string;
    graphqlApiId: string;
    ADMIN_GRAPHQL_API: string;
    Environment: string;
    clusterId: string;
    // clusterEndpoint: string;
    // firebaseDeviceToken?: string;
    // firebase_private_key_id: string;
    // firebase_private_key: string;
    // firebase_client_email: string;
    // firebase_client_id: string;
    // branch_key: string;
    // branch_secret: string;
    profileDomain: string;
    vpcId: string;
    redisSGId: string;
    dynamoKey: Key;
}

export class ChatUsersServiceStack extends Stack {
    constructor(scope: Construct, id: string, props: ServiceStackProps) {
        super(scope, id, props);
        const api = GraphqlApi.fromGraphqlApiAttributes(this, "t", {
            graphqlApiId: props?.graphqlApiId,
        })
        const adminApi = GraphqlApi.fromGraphqlApiAttributes(this, "a", {
            graphqlApiId: props?.ADMIN_GRAPHQL_API,
        });

        // BUCKETS
        const assetsBucket = Bucket.fromBucketArn(this, 'assetsBucket', `arn:aws:s3:::${props.Environment}-fisll-assets`);

        const WarmUpChatUsersLambda = new Rule(this, 'WarmUpChatUsersLambda', {
            schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
        });

        // const chatImageBucket = new Bucket(this, "chatImageBucket", {
        //     bucketName: `${props.Environment}-chat-image-bucket`,
        //     cors: [{
        //         allowedMethods: [HttpMethods.GET, HttpMethods.PUT, HttpMethods.POST],
        //         allowedOrigins: ["*"],
        //         allowedHeaders: ["*"],
        //     }],
        //     removalPolicy: RemovalPolicy.DESTROY,
        // });
        // const originAccessIdentity = new OriginAccessIdentity(this, 'chatImageBucketOAI');
        // chatImageBucket.grantRead(originAccessIdentity);
        // const chatImageDistribution = new Distribution(this, 'chatImageDistribution', {
        //     defaultBehavior: {
        //         origin: new S3Origin(chatImageBucket, {
        //             originAccessIdentity: originAccessIdentity,
        //         }),
        //         allowedMethods: AllowedMethods.ALLOW_GET_HEAD,
        //         cachePolicy: CachePolicy.CACHING_OPTIMIZED,
        //         viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        //         responseHeadersPolicy: new ResponseHeadersPolicy(this, 'CORS-Allow-All-Chat-Images', {
        //             responseHeadersPolicyName: `${props.Environment}-CORS-Allow-All-Chat-Images`,
        //             corsBehavior: {
        //                 accessControlAllowCredentials: false,
        //                 accessControlAllowHeaders: ['*'],
        //                 accessControlAllowMethods: ['GET'],
        //                 accessControlAllowOrigins: ['*'],
        //                 originOverride: true,
        //             },
        //         }),
        //     },
        // });
        const layerArn = StringParameter.valueForStringParameter(
            this,
            `/layers/shared-nodejs/${props.Environment}`
        );
        const sharedLayer = LayerVersion.fromLayerVersionArn(this, "SharedLayerImported", layerArn);
        const secretManager = Secret.fromSecretNameV2(this, 'secret', `${props.Environment}/fisll/secret`);
        const vpc = Vpc.fromLookup(this, 'ImportedVpc', {
            vpcId: props?.vpcId,
        });
        const existingRedisSG = SecurityGroup.fromSecurityGroupId(this, "ImportedRedisSG",
            props?.redisSGId || "",
            { mutable: false, }
        );
        const chatUsersHandler = new NodejsFunction(this, 'chatusers', {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(15),
            entry: "src/chatusers/index.ts",
            functionName: this.node.id,
            layers: [sharedLayer],
            tracing: Tracing.ACTIVE,
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
            },
            vpc,
            securityGroups: [existingRedisSG],
            handler: "handler",
            environment: {
                CHAT_IMAGE_BUCKET: `${props.Environment}-chat-image-bucket`,
                FISLL_ASSETS_BUCKET: assetsBucket.bucketName,
                APP_SECRET_NAME: secretManager.secretName,
                // DB_CLUSTER_ENDPOINT: props?.clusterEndpoint,
                // CHAT_IMAGE_BUCKET_URL: chatImageDistribution.distributionDomainName,
            },
        });
        secretManager.grantRead(chatUsersHandler);
        chatUsersHandler.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        chatUsersHandler.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );

        WarmUpChatUsersLambda.addTarget(new LambdaFunction(chatUsersHandler));
        chatUsersHandler.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )
        chatUsersHandler.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [`arn:aws:s3:::${props?.Environment}-chat-image-bucket`, `arn:aws:s3:::${props?.Environment}-chat-image-bucket/*`],
                effect: Effect.ALLOW,
            })
        );

        chatUsersHandler.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [
                    assetsBucket.bucketArn,
                    assetsBucket.bucketArn + "/*",
                ],
                effect: Effect.ALLOW,
            })
        );
        const chatUsersAPI = api.addLambdaDataSource(`${props?.Environment}chatUsersHandler`, chatUsersHandler);

        chatUsersAPI.createResolver("toggleFavouriteChat", {
            typeName: "Mutation",
            fieldName: "toggleFavouriteChat",
        });

        chatUsersAPI.createResolver("toggleMuteChat", {
            typeName: "Mutation",
            fieldName: "toggleMuteChat",
        });


        // FRIEND REQUEST HANDLER & RESOLVER
        const customLogQueue = Queue.fromQueueArn(this, 'customLogQueue',
            `arn:aws:sqs:${props.env?.region}:${props.env?.account}:${props.Environment}-customLogQueue`);

        const WarmUpFriendRequest = new Rule(this, 'WarmUpFriendRequest', {
            schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
        });

        const notificationsTableName = `${props.Environment}-notifications`;

        const userLogActivityTableName = `${props.Environment}-user-log-activity`;


        const friendRequestLambda = new NodejsFunction(this, 'FriendRequest', {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(15),
            memorySize: 512,
            entry: "src/friendRequest/index.ts",
            functionName: props.Environment + "-friend-request",
            layers: [sharedLayer],
            tracing: Tracing.ACTIVE,
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
            },
            vpc,
            securityGroups: [existingRedisSG],
            environment: {
                FISLL_ASSETS_BUCKET: assetsBucket.bucketName,
                PROFILE_DOMAIN: props.profileDomain,
                NOTIFICATIONS_TABLE: notificationsTableName,
                CUSTOM_LOG_QUEUE_URL: customLogQueue.queueUrl,
                APP_SECRET_NAME: secretManager.secretName,
            },
        });
        secretManager.grantRead(friendRequestLambda);
        friendRequestLambda.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        friendRequestLambda.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );
        WarmUpFriendRequest.addTarget(new LambdaFunction(friendRequestLambda));
        customLogQueue.grantSendMessages(friendRequestLambda);
        const notificationsTable = Table.fromTableArn(this, "ImportedNotificationsTable", `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${notificationsTableName}`);
        notificationsTable.grantReadWriteData(friendRequestLambda);

        const userLogActivityTable = Table.fromTableArn(
            this,
            "ImporteduserLogActivityTable",
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${userLogActivityTableName}`);

        userLogActivityTable.grantReadWriteData(friendRequestLambda);
        props.dynamoKey.grantEncryptDecrypt(friendRequestLambda);
        friendRequestLambda.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )
        friendRequestLambda.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:headObject", "s3:PutObject", "s3:GetObject", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [
                    assetsBucket.bucketArn,
                    assetsBucket.bucketArn + "/*",
                ],
                effect: Effect.ALLOW,
            })
        );

        const friendRequestAPI = api.addLambdaDataSource(`${props?.Environment}MobilefriendRequestDataSource`, friendRequestLambda);
        const adminFriendRequestAPI = adminApi.addLambdaDataSource(`${props?.Environment}AdminFriendRequestDataSource`, friendRequestLambda);
        friendRequestAPI.createResolver("sendFriendRequest", {
            typeName: "Mutation",
            fieldName: "sendFriendRequest",
        });
        friendRequestAPI.createResolver("getFriendList", {
            typeName: "Query",
            fieldName: "getFriendList",
        });
        adminFriendRequestAPI.createResolver("getFriendList", {
            typeName: "Query",
            fieldName: "getFriendList",
        });
        friendRequestAPI.createResolver("getPendingFriendRequest", {
            typeName: "Query",
            fieldName: "getPendingFriendRequest",
        });
        // not use in mobile or admin
        // friendRequestAPI.createResolver("getSendFriendRequest", {
        //     typeName: "Query",
        //     fieldName: "getSendFriendRequest",
        // });
        friendRequestAPI.createResolver("updateFriendRequest", {
            typeName: "Query",
            fieldName: "updateFriendRequest",
        });
        friendRequestAPI.createResolver("searchFriends", {
            typeName: "Query",
            fieldName: "searchFriends",
        });

        /**
         * 
         * FRIEND META LAMBDA
         */
        createFriendMetaLambda(this, { ...props, api, customLogQueue, notificationsTable, userLogActivityTable, sharedLayer, vpc, existingRedisSG, secretManager, assetsBucket });
    }
}
