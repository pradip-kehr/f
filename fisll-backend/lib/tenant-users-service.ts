import { Construct } from "constructs";
import { RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import { LayerVersion, Runtime, Tracing, } from "aws-cdk-lib/aws-lambda";
import { Effect, ManagedPolicy, PolicyStatement, Role, ServicePrincipal } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from 'aws-cdk-lib/aws-events';
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets';
import { Duration } from 'aws-cdk-lib';
import { BlockPublicAccess, Bucket, BucketEncryption, CfnBucket, EventType, HttpMethods, StorageClass } from "aws-cdk-lib/aws-s3";
import { LambdaDestination } from "aws-cdk-lib/aws-s3-notifications";
import { GraphqlApi } from "aws-cdk-lib/aws-appsync";
import { AllowedMethods, CachePolicy, CfnDistribution, CfnOriginAccessControl, Distribution, ResponseHeadersPolicy, ViewerProtocolPolicy } from "aws-cdk-lib/aws-cloudfront";
import { S3Origin } from "aws-cdk-lib/aws-cloudfront-origins";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";
import { Table, } from "aws-cdk-lib/aws-dynamodb";
import { Queue } from "aws-cdk-lib/aws-sqs";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { StringParameter } from 'aws-cdk-lib/aws-ssm';
import { Key } from "aws-cdk-lib/aws-kms";
import { Secret } from "aws-cdk-lib/aws-secretsmanager";
import { SecurityGroup, Vpc } from "aws-cdk-lib/aws-ec2";
import { createTenantUserWriteLambda } from "../src/lambdas/tenant_user_write.lambda";
import { createTenantUserReadLambda } from "../src/lambdas/tenant_user_read.lambda";
import { createTenantUserProfileLambda } from "../src/lambdas/tenant_user_profile.lambda";
import { createTenantUserReferralLambda } from "../src/lambdas/tenant_user_referral.lambda";
import { createTenantUserGamificationLambda } from "../src/lambdas/tenant_user_gamification.lambda";
import { createTenantUserSandboxLambda } from "../src/lambdas/tenant_user_sandbox.lambda";
import { createTenantUserChatNotificationLambda } from "../src/lambdas/tenant_user_chat_notification.lambda";
import { createTenantUserMiscLambda } from "../src/lambdas/tenant_user_misc.lambda";
import { createTenantUserRemoveLambda } from "../src/lambdas/tenant_user_remove.lambda";

export interface TenantUsersServiceStackProps extends StackProps {
    userPool: string;
    TenantApi: string;
    ADMIN_GRAPHQL_API: string;
    Environment: string;
    clusterId: string;
    deepLinkPreviewUrl: string;
    dynamoKey: Key;
    profileDomain: string;
    vpcId: string;
    redisSGId: string;
    env: { account: string; region: string };
    // clusterEndpoint: string;
    // branch_key: string;
    // branch_secret: string;
    // firebaseDeviceToken: string;
    // firebase_private_key_id: string;
    // firebase_private_key: string;
    // firebase_client_email: string;
    // firebase_client_id: string;
    // agoraAppId?: string;
    // appcert?: string;
    // agoraApp?: string;
    // agoraorg?: string;
    // AmplitudeKey: string;
    // amplitudesecretkey: string;
}
export class TenantUsersServiceStack extends Stack {
    constructor(
        scope: Construct,
        id: string,
        props: TenantUsersServiceStackProps
    ) {
        super(scope, id, props);

        const gamificationLevelQueue = Queue.fromQueueArn(this, 'gamificationLevelQueue',
            `arn:aws:sqs:${props.env?.region}:${props.env?.account}:${props.Environment}-gamiFicationLevelQueue`);
        new Rule(this, 'WarmUpTenantUserLambda', {
            schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
        });

        // Dynamo Tables
        const gamificationSettingTable = Table.fromTableArn(this, 'ImportedGamificationSettingTable', `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-gamification-setting`);
        const sessionsTable = Table.fromTableArn(
            this,
            "ImportedSessionsTable",
            `arn:aws:dynamodb:${props.env.region}:${props.env.account}:table/${props?.Environment}-sessions`
        );
        const userEventTable = Table.fromTableArn(
            this,
            "ImportedUserEventTable",
            `arn:aws:dynamodb:${props.env.region}:${props.env.account}:table/${props?.Environment}-user-events`
        );
        const userAmplitudeEventTable = Table.fromTableArn(
            this,
            "ImportedUserAmplitudeEventTable",
            `arn:aws:dynamodb:${props.env.region}:${props.env.account}:table/${props?.Environment}-user-amplitude-event`
        );
        const userLogActivityTable = Table.fromTableArn(
            this,
            "ImporteduserLogActivityTable",
            `arn:aws:dynamodb:${props?.env?.region}:${props?.env?.account}:table/${props?.Environment}-user-log-activity`);

        const gameShareTable = Table.fromTableArn(
            this,
            "ImportedGameShareTable",
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-game-shares`
        );
        const reelLikeTable = Table.fromTableArn(this, 'ImportedReelLikeTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props?.Environment}-reel-likes`);
        const reelSaveTable = Table.fromTableArn(this, 'ImportedReelSaveTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props?.Environment}-reel-save`);
        const reelShareTable = Table.fromTableArn(this, 'ImportedReelShareTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props?.Environment}-reel-shares`);
        const reelViewTable = Table.fromTableArn(this, 'ImportedReelViewTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props?.Environment}-reel-views`);
        const reelCommentTable = Table.fromTableArn(this, 'ImportedReelCommentTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props?.Environment}-comments`);
        const commentLikeTable = Table.fromTableArn(this, 'ImportedCommentLikeTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-comment-likes`);
        const secretManager = Secret.fromSecretNameV2(this, 'secret', `${props.Environment}/fisll/secret`);
        // Create version       
        const api = GraphqlApi.fromGraphqlApiAttributes(this, "t", {
            graphqlApiId: props.TenantApi,
        });
        const adminApi = GraphqlApi.fromGraphqlApiAttributes(this, "a", {
            graphqlApiId: props.ADMIN_GRAPHQL_API,
        });
        const backgroundQueue = new Queue(this, 'BackgroundQueueTenantUser', {
            visibilityTimeout: Duration.seconds(60),
        });
        const customLogQueue = Queue.fromQueueArn(this, 'customLogQueue',
            `arn:aws:sqs:${props.env?.region}:${props.env?.account}:${props.Environment}-customLogQueue`);
        const layerArn = StringParameter.valueForStringParameter(
            this,
            `/layers/shared-nodejs/${props.Environment}`
        );

        const sharedLayer = LayerVersion.fromLayerVersionArn(this, "SharedLayerImported", layerArn);

        const lambdaRole = new Role(this, 'TenantWorkerRole', {
            assumedBy: new ServicePrincipal('lambda.amazonaws.com'),
            managedPolicies: [
                ManagedPolicy.fromAwsManagedPolicyName(
                    'service-role/AWSLambdaBasicExecutionRole'
                ),
                ManagedPolicy.fromAwsManagedPolicyName(
                    'service-role/AWSLambdaVPCAccessExecutionRole'
                ),
            ],
            roleName: `${props.Environment}-tenant-worker-role`,
        });
        const notificationsTableName = `${props.Environment}-notifications`;
        const vpc = Vpc.fromLookup(this, 'ImportedVpc', {
            vpcId: props?.vpcId,
        });
        const existingRedisSG = SecurityGroup.fromSecurityGroupId(this, "ImportedRedisSG",
            props?.redisSGId || "",
            { mutable: false, }
        );
        // vpc.addInterfaceEndpoint("SecretsManagerEndpoint", {
        //     service: InterfaceVpcEndpointAwsService.SECRETS_MANAGER,
        // });

        const backgroundWorkerFn = new NodejsFunction(this, 'tenant-user-background-worker', {
            runtime: Runtime.NODEJS_20_X,
            handler: 'handler',
            memorySize: 256,
            functionName: `${props.Environment}-tenant-user-background-worker`,
            entry: 'src/tenantUser/tenantUserBackgroundWorker.ts',
            layers: [sharedLayer],
            role: lambdaRole,
            tracing: Tracing.ACTIVE,
            vpc,
            securityGroups: [existingRedisSG],
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
                forceDockerBundling: false,
            },
            environment: {
                NOTIFICATIONS_TABLE_NAME: notificationsTableName,
                FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
                CUSTOM_LOG_QUEUE_URL: customLogQueue.queueUrl,
                GAMIFICATION_LEVEL_QUEUE_URL: gamificationLevelQueue.queueUrl,
                APP_SECRET_NAME: secretManager.secretName,
                // DB_CLUSTER_ENDPOINT: props.clusterEndpoint,
                // FIREBASE_DEVICE_TOKEN: props.firebaseDeviceToken || "",
                // FIREBASE_PRIVATE_KEY_ID: props.firebase_private_key_id,
                // FIREBASE_PRIVATE_KEY: props.firebase_private_key,
                // FIREBASE_CLIENT_EMAIL: props.firebase_client_email,
                // FIREBASE_CLIENT_ID: props.firebase_client_id,
            }
        });
        secretManager.grantRead(backgroundWorkerFn);
        backgroundWorkerFn.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        backgroundWorkerFn.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );
        backgroundWorkerFn.addEventSource(new SqsEventSource(backgroundQueue));
        customLogQueue.grantSendMessages(backgroundWorkerFn);
        gamificationLevelQueue.grantSendMessages(backgroundWorkerFn);

        const notificationsTable = Table.fromTableArn(
            this,
            "ImportedNotificationsTable",
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${notificationsTableName}`
        );

        notificationsTable.grantReadWriteData(backgroundWorkerFn);
        props.dynamoKey?.grantEncryptDecrypt(backgroundWorkerFn);
        let FisllAssetsBucket: any;
        if (["qa", "devnew"].includes(props.Environment)) {
            FisllAssetsBucket = Bucket.fromBucketName(this, "FisllAssetsBucket", `${props.Environment}-fisll-assets`);
        } else {
            FisllAssetsBucket = new Bucket(this, "AssetsBucket", {
                bucketName: `${props.Environment}-fisll-assets`,
                lifecycleRules: [
                    {
                        enabled: true,
                        expiration: Duration.days(365),
                        transitions: [
                            {
                                storageClass: StorageClass.INFREQUENT_ACCESS,
                                transitionAfter: Duration.days(30)
                            },
                            {
                                storageClass: StorageClass.GLACIER,
                                transitionAfter: Duration.days(90),
                            },
                        ],
                        noncurrentVersionExpiration: Duration.days(90),
                    }
                ],
                cors: [
                    {
                        allowedMethods: [HttpMethods.GET, HttpMethods.POST, HttpMethods.PUT],
                        allowedOrigins: ["*"],
                        allowedHeaders: ["*"]
                    }
                ],
                removalPolicy: RemovalPolicy.RETAIN,
                versioned: true,
                objectLockEnabled: true,
                blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
                encryption: BucketEncryption.S3_MANAGED,
                autoDeleteObjects: false,
            });
            const cfnAssetsBucket = FisllAssetsBucket.node.defaultChild as CfnBucket;
            cfnAssetsBucket.objectLockConfiguration = {
                objectLockEnabled: 'Enabled',
                rule: {
                    defaultRetention: {
                        mode: 'COMPLIANCE',
                        days: 365,
                    },
                },
            };
        }

        // L1 Configuration (retention)
        const oac = new CfnOriginAccessControl(this, "AssetsOAC", {
            originAccessControlConfig: {
                name: `${props.Environment}-fisll-assets-oac`,
                description: "OAC for CloudFront to access S3 securely",
                originAccessControlOriginType: "s3",
                signingBehavior: "always",
                signingProtocol: "sigv4",
            },
        });
        const assetsDistribution = new Distribution(this, 'assets-distribution', {
            defaultBehavior: {
                origin: new S3Origin(FisllAssetsBucket),
                allowedMethods: AllowedMethods.ALLOW_GET_HEAD,
                cachePolicy: CachePolicy.CACHING_OPTIMIZED,
                viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
                responseHeadersPolicy: new ResponseHeadersPolicy(this, 'CORS-Policy', {
                    responseHeadersPolicyName: `${props.Environment}-CORS-Allow-All-ASSETS`,
                    corsBehavior: {
                        accessControlAllowCredentials: false,
                        accessControlAllowHeaders: ['*'],
                        accessControlAllowMethods: ['GET'],
                        accessControlAllowOrigins: ['*'], // or restrict to your domain
                        originOverride: true,
                    },
                }),
            },
        });
        const cfnDistribution = assetsDistribution.node.defaultChild as CfnDistribution;
        cfnDistribution.addPropertyOverride(
            "DistributionConfig.Origins.0.OriginAccessControlId",
            oac.attrId
        );
        // REQUIRED: remove legacy OAI config
        cfnDistribution.addPropertyOverride(
            "DistributionConfig.Origins.0.S3OriginConfig.OriginAccessIdentity",
            ""
        );
        FisllAssetsBucket.addToResourcePolicy(
            new PolicyStatement({
                sid: "AllowCloudFrontServiceAccessOnly",
                effect: Effect.ALLOW,
                principals: [new ServicePrincipal("cloudfront.amazonaws.com")],
                actions: ["s3:*"],
                resources: [`${FisllAssetsBucket.bucketArn}/*`],
                conditions: {
                    StringEquals: {
                        "AWS:SourceArn": `arn:aws:cloudfront::${this.account}:distribution/${assetsDistribution.distributionId}`,
                    },
                },
            })
        );
        const imageProcessorFunction = new NodejsFunction(this, "imageProcessor", {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(15),
            memorySize: 512,
            entry: "src/imageProcessor/index.ts",
            functionName: this.node.id + "-imageProcessor",
            handler: "handler",
            tracing: Tracing.ACTIVE,
            vpc,
            securityGroups: [existingRedisSG],
            environment: {
                ENVIROMENT: props.Environment,
                USER_POOL: props.userPool,
                FISLL_ASSETS_BUCKET: FisllAssetsBucket.bucketName,
                PROFILE_DOMAIN: props.profileDomain,
                APP_SECRET_NAME: secretManager.secretName,
                // DB_CLUSTER_ENDPOINT: props.clusterEndpoint,
            },
            layers: [sharedLayer],
            bundling: {
                externalModules: ['sharp', 'sequelize', 'pg', 'pg-hstore'],
                // nodeModules: ['sharp'],
                // forceDockerBundling: false,
            },
        });
        secretManager.grantRead(imageProcessorFunction);
        imageProcessorFunction.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        imageProcessorFunction.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );
        const courseimageProcessor = new NodejsFunction(this, "courseImageProcessor", {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(15),
            memorySize: 512,
            entry: "src/courses/imageProcessor.ts",
            functionName: this.node.id + "-course-imageProcessor",
            tracing: Tracing.ACTIVE,
            handler: "handler",
            vpc,
            securityGroups: [existingRedisSG],
            environment: {
                ENVIROMENT: props.Environment,
                FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
                APP_SECRET_NAME: secretManager.secretName,
                // DB_CLUSTER_ENDPOINT: props.clusterEndpoint,
            },
            layers: [sharedLayer],
            bundling: {
                externalModules: ['sharp', 'sequelize', 'pg', 'pg-hstore'],
                // nodeModules: ['sharp'],
                // forceDockerBundling: false,
            },
        });
        secretManager.grantRead(courseimageProcessor);
        courseimageProcessor.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        courseimageProcessor.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );
        const commonTenantUserProps = {
            ...props,
            api,
            adminApi,
            sharedLayer,
            vpc,
            securityGroup: existingRedisSG,
            secret: secretManager,
            assetsBucket: FisllAssetsBucket,
            assetsDistributionDomain: assetsDistribution.distributionDomainName,
            backgroundQueue,
            customLogQueue,
            gamificationSettingTable,
            lambdaRole,
            userLogActivityTable,
            gameShareTable,
            reelLikeTable,
            reelSaveTable,
            reelShareTable,
            reelViewTable,
            reelCommentTable,
            commentLikeTable,
            notificationsTable,
        };

        /**
         * 
         * TENANT USER WRITE LAMBDA
         */
        createTenantUserWriteLambda(this, commonTenantUserProps);

        /**
         * 
         * TENANT USER READ LAMBDA
         */
        createTenantUserReadLambda(this, commonTenantUserProps);

        /**
         * 
         * TENANT USER PROFILE LAMBDA
         */
        createTenantUserProfileLambda(this, commonTenantUserProps);

        /**
         * 
         * TENANT USER REFERRAL LAMBDA
         */
        createTenantUserReferralLambda(this, commonTenantUserProps);

        /**
         * 
         * TENANT USER GAMIFICATION LAMBDA
         */
        createTenantUserGamificationLambda(this, commonTenantUserProps);

        /**
         * 
         * TENANT USER SANDBOX LAMBDA
         */
        createTenantUserSandboxLambda(this, commonTenantUserProps);

        /**
         * 
         * TENANT USER CHAT NOTIFICATION LAMBDA
         */
        createTenantUserChatNotificationLambda(this, commonTenantUserProps);

        /**
         * 
         * TENANT USER MISC LAMBDA
         */
        createTenantUserMiscLambda(this, commonTenantUserProps);

        /**
        * 
        * TENANT USER REMOVE LAMBDA
        */
        createTenantUserRemoveLambda(this, commonTenantUserProps);


        props.dynamoKey?.grantEncryptDecrypt(lambdaRole);

        backgroundWorkerFn.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [FisllAssetsBucket.bucketArn, FisllAssetsBucket.bucketArn + "/*"],
                effect: Effect.ALLOW,
            })
        );

        imageProcessorFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [FisllAssetsBucket.bucketArn, FisllAssetsBucket.bucketArn + "/*"],
                effect: Effect.ALLOW,
            })
        );

        courseimageProcessor.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [FisllAssetsBucket.bucketArn, FisllAssetsBucket.bucketArn + "/*"],
                effect: Effect.ALLOW,
            })
        );

        imageProcessorFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ['rekognition:*'],
                resources: ['*'],
                effect: Effect.ALLOW,
            }));

        // Grant S3 read/write permissions
        FisllAssetsBucket.grantReadWrite(imageProcessorFunction);
        FisllAssetsBucket.grantReadWrite(courseimageProcessor);
        FisllAssetsBucket.addEventNotification(
            EventType.OBJECT_CREATED,
            new LambdaDestination(imageProcessorFunction),
            { prefix: "profile-images/" }
        );
        FisllAssetsBucket.addEventNotification(
            EventType.OBJECT_CREATED,
            new LambdaDestination(courseimageProcessor),
            { prefix: "courses/original/" }
        );

        courseimageProcessor.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        courseimageProcessor.addToRolePolicy(
            new PolicyStatement({
                actions: ['rekognition:*'],
                resources: ['*'],
                effect: Effect.ALLOW,
            }));

        imageProcessorFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        backgroundWorkerFn.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [
                    `arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`,
                ],
                effect: Effect.ALLOW,
            })
        );


        // User Metrix Service Resolvers & Handler
        const WarmUpUserMatrixLambda = new Rule(this, "WarmUpUserMatrixLambda", {
            schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
        });
        const WarmUpUserAmplitudeEventLambda = new Rule(this, "WarmUpUserAmplitudeEventLambda", {
            schedule: Schedule.rate(Duration.hours(6)), // every 6 hours
        });

        const userMatrixServiceLambda = new NodejsFunction(
            this,
            `${props.Environment}userMatrixService`,
            {
                runtime: Runtime.NODEJS_20_X,
                timeout: Duration.minutes(10),
                memorySize: 512,
                entry: "src/userMatrix/index.ts",
                functionName: props.Environment + "-user-matrix-service",
                handler: "handler",
                layers: [sharedLayer],
                tracing: Tracing.ACTIVE,
                vpc,
                securityGroups: [existingRedisSG],
                bundling: {
                    externalModules: ['sequelize', 'pg', 'pg-hstore'],
                },
                environment: {
                    ENVIROMENT: props.Environment,
                    USER_POOL: props.userPool,
                    SESSION_TABLE: sessionsTable.tableName,
                    COMMENT_TABLE: userEventTable.tableName,
                    USER_AMPLITUDE_EVENT_TABLE: userAmplitudeEventTable.tableName,
                    AMPLITUDE_ENDPOINT: 'https://amplitude.com/api/2',
                    APP_SECRET_NAME: secretManager.secretName,
                    FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
                    // AMPLITUDE_API_KEY: props.AmplitudeKey,
                    // AMPLITUDE_API_SECRET: props.AmplitudeSECRETKey,
                    // DB_CLUSTER_ENDPOINT: props?.clusterEndpoint,
                },
            }
        );
        secretManager.grantRead(userMatrixServiceLambda);
        userMatrixServiceLambda.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        userMatrixServiceLambda.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );
        userMatrixServiceLambda.addToRolePolicy(
            new PolicyStatement({
                actions: [
                    "s3:*Object", "s3:ListBucket", "s3:ListObjectsV2",
                ],
                resources: [`arn:aws:s3:::${props.Environment}-fisll-assets`, `arn:aws:s3:::${props.Environment}-fisll-assets/*`],
                effect: Effect.ALLOW,
            })
        )
        const userMatrixServiceLambdaEvent = new NodejsFunction(
            this,
            `${props.Environment}userMatrixServiceEvent`,
            {
                runtime: Runtime.NODEJS_20_X,
                timeout: Duration.minutes(10),
                memorySize: 512,
                entry: "src/userMatrix/user-matrix-event.ts",
                functionName: this.node.id + "-user-matrix-service-event",
                handler: "handler",
                layers: [sharedLayer],
                tracing: Tracing.ACTIVE,
                vpc,
                securityGroups: [existingRedisSG],
                bundling: {
                    externalModules: ['sequelize', 'pg', 'pg-hstore'],
                },
                environment: {
                    ENVIROMENT: props.Environment,
                    USER_POOL: props.userPool,
                    USER_AMPLITUDE_EVENT_TABLE: userAmplitudeEventTable.tableName,
                    AMPLITUDE_ENDPOINT: 'https://amplitude.com/api/2',
                    APP_SECRET_NAME: secretManager.secretName,
                    // AMPLITUDE_API_KEY: props.AmplitudeKey,
                    // AMPLITUDE_API_SECRET: props.AmplitudeSECRETKey,
                },
            }
        );
        secretManager.grantRead(userMatrixServiceLambdaEvent);
        userMatrixServiceLambdaEvent.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        userMatrixServiceLambdaEvent.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );

        WarmUpUserMatrixLambda.addTarget(
            new LambdaFunction(userMatrixServiceLambda)
        );
        WarmUpUserAmplitudeEventLambda.addTarget(
            new LambdaFunction(userMatrixServiceLambdaEvent)
        );
        sessionsTable.grantReadWriteData(userMatrixServiceLambda);
        userEventTable.grantReadWriteData(userMatrixServiceLambda);
        userAmplitudeEventTable.grantReadWriteData(userMatrixServiceLambda);
        userAmplitudeEventTable.grantReadWriteData(userMatrixServiceLambdaEvent);
        const userMatrixServiceDS = adminApi.addLambdaDataSource(
            `${props.Environment}UserMatrixServiceDataSource`,
            userMatrixServiceLambda
        );
        // not use in mobile or admin
        // userMatrixServiceDS.createResolver("addUserMatrix", {
        //     typeName: "Mutation",
        //     fieldName: "addUserMatrix",
        // });
        // userMatrixServiceDS.createResolver("getAllSession", {
        //     typeName: "Query",
        //     fieldName: "getAllSession",
        // });
        userMatrixServiceDS.createResolver("getUserMatrixByUserId", {
            typeName: "Query",
            fieldName: "getUserMatrixByUserId",
        });
        userMatrixServiceDS.createResolver("getUserEvent", {
            typeName: "Query",
            fieldName: "getUserEvent",
        });
    }
}
