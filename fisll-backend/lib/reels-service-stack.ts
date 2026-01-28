import { Stack, Duration, StackProps, RemovalPolicy, } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { LayerVersion, Runtime, Tracing } from 'aws-cdk-lib/aws-lambda';
import { Effect, ManagedPolicy, PolicyStatement, Role, ServicePrincipal } from "aws-cdk-lib/aws-iam";
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Vpc, SecurityGroup, Port } from 'aws-cdk-lib/aws-ec2';
import { Rule } from 'aws-cdk-lib/aws-events';
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets';
import { Queue } from 'aws-cdk-lib/aws-sqs';
import { SqsEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';
import { GraphqlApi } from 'aws-cdk-lib/aws-appsync';
import { Table } from 'aws-cdk-lib/aws-dynamodb';
import { BlockPublicAccess, Bucket, BucketEncryption, CfnBucket, EventType, HttpMethods } from 'aws-cdk-lib/aws-s3';
import { AllowedMethods, CachePolicy, CfnDistribution, CfnOriginAccessControl, Distribution, ResponseHeadersPolicy, ViewerProtocolPolicy } from 'aws-cdk-lib/aws-cloudfront';
import { S3Origin } from 'aws-cdk-lib/aws-cloudfront-origins';
import { LambdaDestination } from 'aws-cdk-lib/aws-s3-notifications';
import { StringParameter } from 'aws-cdk-lib/aws-ssm';
import { Key } from 'aws-cdk-lib/aws-kms';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import { StorageClass } from 'aws-cdk-lib/aws-s3';

import { createReelsReportLambda } from '../src/lambdas/reels_report.lambda';
import { createReelsInteractionLambda } from '../src/lambdas/reels_interaction.lambda';
import { createReelsWriteLambda } from '../src/lambdas/reels_write.lambda';
import { createReelsLambda } from '../src/lambdas/reels.lambda';
import { createChallengeLambda } from '../src/lambdas/challenge.lambda';
import { createChallengeWriteLambda } from '../src/lambdas/challenge_write.lambda';
import { createHashtagLambda } from '../src/lambdas/hashtag.lambda';
import { createReelLikeLambda } from '../src/lambdas/reel_like.lambda';
import { createReelWatchLambda } from '../src/lambdas/reel_watch.lambda';
import { createGamificationLambda } from '../src/lambdas/gamification.lambda';
import { createCommentLambda } from '../src/lambdas/comment.lambda';
import { createCommentWriteLambda } from '../src/lambdas/comment_write.lambda';
export interface ServiceStackProps extends StackProps {
    userPool: string;
    graphqlApiId: string;
    Environment: string;
    clusterId: string;
    redisHost: string;
    redisPort: string;
    vpcId: string;
    redisSGId: string;
    deepLinkPreviewUrl: string,
    profileDomain: string;
    dynamoKey: Key;
    streamingURL: string;
    ADMIN_GRAPHQL_API: string;
    // clusterEndpoint: string;
    // firebaseDeviceToken: string,
    // firebase_private_key_id: string,
    // firebase_private_key: string,
    // firebase_client_email: string,
    // firebase_client_id: string,
    // branch_key: string,
    // branch_secret: string,
}

export class ReelsStackService extends Stack {
    constructor(scope: Construct, id: string, props: ServiceStackProps) {
        super(scope, id, props);

        // Dynamo Tables
        const ReelLikeTable = Table.fromTableArn(this, 'ImportedReelLikeTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props?.Environment}-reel-likes`);
        const ReelSaveTable = Table.fromTableArn(this, 'ImportedReelSaveTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props?.Environment}-reel-save`);
        const ReelShareTable = Table.fromTableArn(this, 'ImportedReelShareTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props?.Environment}-reel-shares`);
        const ReelViewTable = Table.fromTableArn(this, 'ImportedReelViewTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props?.Environment}-reel-views`);
        const ReelCommentTable = Table.fromTableArn(this, 'ImportedReelCommentTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props?.Environment}-comments`);
        const GamificationSettingTable = Table.fromTableArn(this, 'ImportedGamificationSettingTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-gamification-setting`);
        const NotificationTable = Table.fromTableArn(this, "ImportedNotificationsTable",
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-notifications`);
        // const commentTable = Table.fromTableArn(this, 'ImportedCommentTable',
        //     `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-comments`);
        const comment_like = Table.fromTableArn(this, 'ImportedCommentLikeTable',
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-comment-likes`);


        const api = GraphqlApi.fromGraphqlApiAttributes(this, "t", {
            graphqlApiId: props?.graphqlApiId,
        })
        const adminApi = GraphqlApi.fromGraphqlApiAttributes(this, "admin", {
            graphqlApiId: props?.ADMIN_GRAPHQL_API,
        })
        const gamificationLevelQueue = Queue.fromQueueArn(this, 'gamificationLevelQueue',
            `arn:aws:sqs:${props.env?.region}:${props.env?.account}:${props.Environment}-gamiFicationLevelQueue`);

        const customLogQueue = Queue.fromQueueArn(this, 'customLogQueue',
            `arn:aws:sqs:${props.env?.region}:${props.env?.account}:${props.Environment}-customLogQueue`);

        const backgroundQueue = new Queue(this, 'BackgroundQueueReels', {
            visibilityTimeout: Duration.seconds(960),
        });

        const layerArn = StringParameter.valueForStringParameter(
            this,
            `/layers/shared-nodejs/${props.Environment}`
        ); const sharedLayer = LayerVersion.fromLayerVersionArn(this, "SharedLayerImported", layerArn);


        // BUCKETS
        const uploadBucket = new Bucket(this, "fisllVideoUploadBucket", {
            bucketName: `${props.Environment}-fisll-video-upload`,
            removalPolicy: RemovalPolicy.RETAIN,
            versioned: true,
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
            objectLockEnabled: true,
            blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
            encryption: BucketEncryption.S3_MANAGED,
            autoDeleteObjects: false,
            cors: [
                {
                    allowedMethods: [HttpMethods.GET, HttpMethods.POST, HttpMethods.PUT],
                    allowedOrigins: ["*"],
                    allowedHeaders: ["*"]
                }
            ]

        });

        // L1 Configuration (retention)
        const cfnUploadBucket = uploadBucket.node.defaultChild as CfnBucket;
        cfnUploadBucket.objectLockConfiguration = {
            objectLockEnabled: 'Enabled',
            rule: {
                defaultRetention: {
                    mode: 'COMPLIANCE',
                    days: 365,
                },
            },
        };

        const streamingBucket = new Bucket(this, "fisllVideoStreamingBucket", {
            bucketName: `${props.Environment}-fisll-video-streaming`,
            removalPolicy: RemovalPolicy.RETAIN,
            versioned: true,
            objectLockEnabled: true,
            blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
            encryption: BucketEncryption.S3_MANAGED,
            autoDeleteObjects: false,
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
            ]
        });
        // L1 Configuration (retention)
        const oac = new CfnOriginAccessControl(this, "StreamingOAC", {
            originAccessControlConfig: {
                name: `${props.Environment}-fisll-streaming-originAccessControl`,
                description: "OAC for CloudFront to access S3 securely",
                originAccessControlOriginType: "s3",
                signingBehavior: "always",
                signingProtocol: "sigv4",
            },
        });
        const cfnStreamBucket = streamingBucket.node.defaultChild as CfnBucket;
        cfnStreamBucket.objectLockConfiguration = {
            objectLockEnabled: 'Enabled',
            rule: {
                defaultRetention: {
                    mode: 'COMPLIANCE',
                    days: 365,
                },
            },
        };
        const streamingDistribution = new Distribution(this, 'video-streaming-distribution', {
            defaultBehavior: {
                origin: new S3Origin(streamingBucket),
                allowedMethods: AllowedMethods.ALLOW_GET_HEAD,
                cachePolicy: CachePolicy.CACHING_OPTIMIZED,
                viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
                responseHeadersPolicy: new ResponseHeadersPolicy(this, 'CORS-Policy', {
                    responseHeadersPolicyName: `${props.Environment}-CORS-Allow-All`,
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
        const cfnDistribution = streamingDistribution.node.defaultChild as CfnDistribution;
        cfnDistribution.addPropertyOverride(
            "DistributionConfig.Origins.0.OriginAccessControlId",
            oac.attrId
        );
        // REQUIRED: remove legacy OAI config
        cfnDistribution.addPropertyOverride(
            "DistributionConfig.Origins.0.S3OriginConfig.OriginAccessIdentity",
            ""
        );
        const vpc = Vpc.fromLookup(this, 'ImportedVpc', {
            vpcId: props?.vpcId,
        });
        streamingBucket.addToResourcePolicy(
            new PolicyStatement({
                sid: "AllowCloudFrontServiceAccessOnly",
                effect: Effect.ALLOW,
                principals: [new ServicePrincipal("cloudfront.amazonaws.com")],
                actions: ["s3:*"],
                resources: [`${streamingBucket.bucketArn}/*`],
                conditions: {
                    StringEquals: {
                        "AWS:SourceArn": `arn:aws:cloudfront::${this.account}:distribution/${streamingDistribution.distributionId}`,
                    },
                },
            })
        );
        const notificationsTableName = `${props.Environment}-notifications`;
        const existingRedisSG = SecurityGroup.fromSecurityGroupId(this, 'ImportedRedisSG', props?.redisSGId);
        const lambdaSG = new SecurityGroup(this, 'LambdaSG', {
            vpc,
            description: 'Security group for Lambda to access Redis',
            allowAllOutbound: true,
        });
        existingRedisSG.addIngressRule(lambdaSG, Port.tcp(6379), 'Allow Lambda to access Redis');
        const secret = Secret.fromSecretNameV2(this, 'secret', `${props.Environment}/fisll/secret`);
        const table = Table.fromTableAttributes(this, 'ImportedTable', {
            tableName: ReelLikeTable.tableName,
        });

        /**
         * 
         * REEL LAMBDA
         */
        createReelsLambda(this, {
            ...props,
            api,
            adminApi,
            sharedLayer,
            vpc,
            lambdaSG,
            uploadBucket,
            streamingBucket,
            streamingDistributionDomain: streamingDistribution.distributionDomainName,
            assetsBucketName: `${props.Environment}-fisll-assets`,
            secret,
            ReelLikeTable,
            ReelShareTable,
            ReelSaveTable,
            table,
            backgroundQueue,
            customLogQueue,
            gamificationLevelQueue,
            dynamoKey: props.dynamoKey
        });

        const backgroundWorkerFn = new NodejsFunction(this, 'reels-background-worker', {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(15),
            memorySize: 512,
            entry: "src/reel/background-worker.ts",
            functionName: this.node.id + "-reels-background-worker",
            handler: "handler",
            tracing: Tracing.ACTIVE,
            layers: [sharedLayer],
            vpc,
            securityGroups: [lambdaSG],
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
            },
            environment: {
                DEEP_LINK_PREVIEW_URL: props?.deepLinkPreviewUrl,
                APP_SECRET_NAME: secret.secretName,
            },
        });
        secret.grantRead(backgroundWorkerFn);
        backgroundWorkerFn.addEventSource(new SqsEventSource(backgroundQueue));
        const mediaConvertRole = new Role(this, "MediaConvertRole", {
            assumedBy: new ServicePrincipal("mediaconvert.amazonaws.com"),
        });
        const videoConverterFunction = new NodejsFunction(this, "videoConverterFunction", {
            runtime: Runtime.NODEJS_20_X,
            memorySize: 512,
            entry: "src/reel/video-converter.ts",
            handler: "handler",
            functionName: this.node.id + "-converter",
            timeout: Duration.minutes(15),
            layers: [sharedLayer],
            tracing: Tracing.ACTIVE,
            vpc,
            securityGroups: [lambdaSG],
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
            },
            environment: {
                FISLL_VIDEO_BUCKET: uploadBucket.bucketName,
                FISLL_STREAMING_BUCKET: streamingBucket.bucketName,
                MEDIA_CONVERT_ROLE_ARN: mediaConvertRole.roleArn,
                APP_SECRET_NAME: secret.secretName,
            },
        });
        secret.grantRead(videoConverterFunction);
        const mediaConvertCompleteRule = new Rule(this, 'MediaConvertCompleteRule', {
            eventPattern: {
                source: ['aws.mediaconvert'],
                detailType: ['MediaConvert Job State Change'],
                detail: {
                    status: ['COMPLETE', 'ERROR'], // or ['ERROR', 'COMPLETE'] if you want both
                },
            },
        });
        const jobStatusUpdateLambda = new NodejsFunction(this, 'MediaConvertJobUpdateLambda', {
            runtime: Runtime.NODEJS_20_X,
            memorySize: 512,
            entry: "src/reel/video-convert-status.ts",
            functionName: `${this.node.id}-convert-status`,
            timeout: Duration.minutes(15),
            handler: 'handler',
            layers: [sharedLayer],
            tracing: Tracing.ACTIVE,
            vpc,
            securityGroups: [lambdaSG],
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
            },
            environment: {
                FISLL_STREAMING_BUCKET: streamingBucket.bucketName,
                NOTIFICATIONS_TABLE_NAME: notificationsTableName,
                CUSTOM_LOG_QUEUE_URL: customLogQueue.queueUrl,
                GAMIFICATION_LEVEL_QUEUE_URL: gamificationLevelQueue.queueUrl,
                APP_SECRET_NAME: secret.secretName,
            },
        });
        secret.grantRead(jobStatusUpdateLambda);
        jobStatusUpdateLambda.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        jobStatusUpdateLambda.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );

        videoConverterFunction.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        videoConverterFunction.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );

        mediaConvertCompleteRule.addTarget(new LambdaFunction(jobStatusUpdateLambda));
        customLogQueue.grantSendMessages(jobStatusUpdateLambda);
        gamificationLevelQueue.grantSendMessages(jobStatusUpdateLambda);
        props.dynamoKey.grantEncryptDecrypt(jobStatusUpdateLambda);
        jobStatusUpdateLambda.addPermission('EventBridgeInvoke', {
            principal: new ServicePrincipal('events.amazonaws.com'),
            sourceArn: mediaConvertCompleteRule.ruleArn,
        });
        mediaConvertRole.addToPolicy(
            new PolicyStatement({
                actions: [
                    "s3:GetObject",
                    "s3:PutObject",
                    "s3:DeleteObject",
                ],
                resources: [
                    `${uploadBucket.bucketArn}/*`,
                    `${streamingBucket.bucketArn}/*`,
                ],
            })
        );

        mediaConvertRole.addToPolicy(
            new PolicyStatement({
                actions: ["mediaconvert:*"],
                resources: ["*"],
                effect: Effect.ALLOW,
            })
        );
        jobStatusUpdateLambda.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )
        backgroundWorkerFn.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        videoConverterFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )
        videoConverterFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["iam:PassRole"],
                resources: [mediaConvertRole.roleArn],
                effect: Effect.ALLOW,
            })
        );
        videoConverterFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:ListBucket"],
                resources: [
                    uploadBucket.bucketArn,
                    streamingBucket.bucketArn,
                ],
                effect: Effect.ALLOW,
            })
        );

        videoConverterFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
                resources: [
                    `${uploadBucket.bucketArn}/*`,
                    `${streamingBucket.bucketArn}/*`,
                ],
                effect: Effect.ALLOW,
            })
        );
        videoConverterFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["mediaconvert:*"],
                resources: ["*"],
                effect: Effect.ALLOW,
            })
        );
        videoConverterFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ['rekognition:*'],
                resources: ['*'],
                effect: Effect.ALLOW,
            }));

        NotificationTable.grantReadWriteData(jobStatusUpdateLambda);


        uploadBucket.addEventNotification(
            EventType.OBJECT_CREATED,
            new LambdaDestination(videoConverterFunction),
            { prefix: "reels/" }
        );
        uploadBucket.addEventNotification(
            EventType.OBJECT_CREATED,
            new LambdaDestination(videoConverterFunction),
            { prefix: "challenges/" }
        );

        const commonLambdaProps = {
            ...props,
            api,
            adminApi,
            sharedLayer,
            vpc,
            lambdaSG,
            uploadBucket,
            streamingBucket,
            streamingDistributionDomain: streamingDistribution.distributionDomainName,
            assetsBucketName: `${props.Environment}-fisll-assets`,
            secret,
            ReelLikeTable,
            ReelSaveTable,
            ReelViewTable,
            ReelCommentTable,
            ReelShareTable,
            GamificationSettingTable,
            NotificationTable,
            CommentLikeTable: comment_like,
            table,
            backgroundQueue,
            customLogQueue,
            gamificationLevelQueue,
        };

        /**
         * 
         * REEL WRITE LAMBDA
         */
        createReelsWriteLambda(this, commonLambdaProps);

        /**
         * 
         * REEL INTERACTION LAMBDA
         */
        createReelsInteractionLambda(this, commonLambdaProps);

        /**
         * 
         * REEL REPORT LAMBDA
         */
        createReelsReportLambda(this, commonLambdaProps);


        /**
         * 
         * CHALLENGE LAMBDA
         */
        createChallengeLambda(this, commonLambdaProps);

        /**
         * 
         * CHALLENGE WRITE LAMBDA
         */
        createChallengeWriteLambda(this, commonLambdaProps);


        /**
         * 
         * HASHTAG LAMBDA
         */
        createHashtagLambda(this, commonLambdaProps);


        /**
         * 
         * REEL LIKE LAMBDA
         */
        createReelLikeLambda(this, commonLambdaProps);


        /**
         * 
         * REEL WATCH LAMBDA
         */
        createReelWatchLambda(this, commonLambdaProps);


        /**
         * 
         * GAMIFICATION LAMBDA
         */
        createGamificationLambda(this, commonLambdaProps);


        /**
         * 
         * COMMENT LAMBDA
         */
        createCommentLambda(this, commonLambdaProps);

        /**
         * 
         * COMMENT WRITE LAMBDA
         */
        createCommentWriteLambda(this, commonLambdaProps);
    }
}
