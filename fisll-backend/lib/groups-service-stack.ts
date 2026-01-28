import { Stack, Duration, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { LayerVersion, Runtime, Tracing } from 'aws-cdk-lib/aws-lambda';
import { Effect, ManagedPolicy, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Rule, Schedule } from 'aws-cdk-lib/aws-events';
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets';
import { GraphqlApi } from 'aws-cdk-lib/aws-appsync';
import { Bucket, EventType } from 'aws-cdk-lib/aws-s3';
import { LambdaDestination } from 'aws-cdk-lib/aws-s3-notifications';
import { StringParameter } from 'aws-cdk-lib/aws-ssm';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import { SecurityGroup, Vpc } from 'aws-cdk-lib/aws-ec2';

import { createGroupMetaLambda } from '../src/lambdas/group_meta.lambda';
import { createGroupJournalLambda } from '../src/lambdas/group_journal.lambda';
import { createGroupCohortLambda } from '../src/lambdas/group_cohort.lambda';
import { createGroupAdminLambda } from '../src/lambdas/group_admin.lambda';
import { createForumMetaLambda } from '../src/lambdas/forum_meta.lambda';

// import { SharedPackageLayer } from './shared-nodejs-layer';

export interface ServiceStackProps extends StackProps {
    graphqlApiId: string;
    ADMIN_GRAPHQL_API: string;
    Environment: string;
    clusterId: string;
    redisHost: string;
    redisPort: string;
    vpcId: string;
    redisSGId: string;
    deepLinkPreviewUrl: string,
    profileDomain: string;
    streamingUrl: string;
    userPool: string;
}

export class GroupsStackService extends Stack {
    constructor(scope: Construct, id: string, props: ServiceStackProps) {
        super(scope, id, props);
        const api = GraphqlApi.fromGraphqlApiAttributes(this, "t", {
            graphqlApiId: props?.graphqlApiId,
        })
        const adminApi = GraphqlApi.fromGraphqlApiAttributes(this, "admin", {
            graphqlApiId: props?.ADMIN_GRAPHQL_API,
        })

        const WarmUpGroupsLambda = new Rule(this, 'WarmUpGroupsLambda', {
            schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
        });

        // Buckets
        const bucketARN = `arn:aws:s3:::${props.Environment}-fisll-assets`;
        const groupBucket = Bucket.fromBucketArn(this, 'AssetsBucket', bucketARN);
        const streamingBucket = Bucket.fromBucketArn(this, 'streamingBucket', `arn:aws:s3:::${props.Environment}-fisll-video-streaming`);
        const assetsBucket = Bucket.fromBucketArn(this, 'assetsBucket', `arn:aws:s3:::${props.Environment}-fisll-assets`);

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

        // Group Lambda
        const groupsHandler = new NodejsFunction(this, 'groups', {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(15),
            memorySize: 512,
            entry: "src/group/index.ts",
            functionName: this.node.id,
            handler: "handler",
            tracing: Tracing.ACTIVE,
            vpc,
            securityGroups: [existingRedisSG],
            layers: [sharedLayer],
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
                // nodeModules: ['sharp'],
                forceDockerBundling: false,
            },
            environment: {
                FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
                FISLL_STREAMING_BUCKET: streamingBucket.bucketName,
                PROFILE_DOMAIN: props.profileDomain,
                STREAMING_URL: props.streamingUrl,
                REDIS_HOST: props?.redisHost,
                REDIS_PORT: props?.redisPort,
                DEEP_LINK_PREVIEW_URL: props?.deepLinkPreviewUrl,
                APP_SECRET_NAME: secretManager.secretName,
            },
        });
        secretManager.grantRead(groupsHandler);

        WarmUpGroupsLambda.addTarget(new LambdaFunction(groupsHandler));

        groupsHandler.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        groupsHandler.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );
        groupsHandler.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        groupsHandler.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
                effect: Effect.ALLOW,
            })
        );

        groupsHandler.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [`arn:aws:s3:::${props.Environment}-fisll-video-streaming`, `arn:aws:s3:::${props.Environment}-fisll-video-streaming/*`],
                effect: Effect.ALLOW,
            })
        );

        // Image Processor
        const imageProcessorFunction = new NodejsFunction(this, "groupImageProcessor", {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(15),
            memorySize: 512,
            entry: "src/group/imageProcess.ts",
            functionName: this.node.id + "-imageProcessor",
            tracing: Tracing.ACTIVE,
            vpc,
            securityGroups: [existingRedisSG],
            handler: "handler",
            environment: {
                ENVIROMENT: props.Environment,
                APP_SECRET_NAME: secretManager.secretName,
                // DB_CLUSTER_ENDPOINT: props.clusterEndpoint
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
        imageProcessorFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [bucketARN, bucketARN + "/*"],
                effect: Effect.ALLOW,
            })
        );

        imageProcessorFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ['rekognition:*'],
                resources: ['*'],
                effect: Effect.ALLOW,
            }));
        groupBucket.grantReadWrite(imageProcessorFunction);
        groupBucket.addEventNotification(
            EventType.OBJECT_CREATED,
            new LambdaDestination(imageProcessorFunction),
            { prefix: "group-profile-images/" }
        );
        streamingBucket.grantReadWrite(groupsHandler);

        imageProcessorFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        const groupsAPI = api.addLambdaDataSource(`${props?.Environment}GroupsHandler`, groupsHandler);
        const adminGroupsAPI = adminApi.addLambdaDataSource(`${props?.Environment}AdminGroupsHandler`, groupsHandler);
        groupsAPI.createResolver("createGroup", {
            typeName: "Mutation",
            fieldName: "createGroup",
        });
        groupsAPI.createResolver("updateGroup", {
            typeName: "Mutation",
            fieldName: "updateGroup",
        });
        groupsAPI.createResolver("deleteGroup", {
            typeName: "Mutation",
            fieldName: "deleteGroup",
        });
        groupsAPI.createResolver("getGroupDetails", {
            typeName: "Query",
            fieldName: "getGroupDetails",
        });

        adminGroupsAPI.createResolver("updateGroup", {
            typeName: "Mutation",
            fieldName: "updateGroup",
        });
        adminGroupsAPI.createResolver("getGroupsList", {
            typeName: "Query",
            fieldName: "getGroupsList",
        });

        /**
         * 
         * GROUP META LAMBDA
         */
        createGroupMetaLambda(this, { ...props, vpc, existingRedisSG, assetsBucket, streamingBucket, api, adminApi, sharedLayer, secretManager });

        /**
         * 
         * GROUP JOURNAL LAMBDA
         */
        createGroupJournalLambda(this, { ...props, vpc, existingRedisSG, assetsBucket, streamingBucket, api, adminApi, sharedLayer, secretManager });

        /**
         * 
         * GROUP COHORT LAMBDA
         */
        createGroupCohortLambda(this, { ...props, vpc, existingRedisSG, assetsBucket, streamingBucket, api, adminApi, sharedLayer, secretManager });

        /**
         * 
         * GROUP ADMIN LAMBDA
         */
        createGroupAdminLambda(this, { ...props, vpc, existingRedisSG, assetsBucket, streamingBucket, api, adminApi, sharedLayer, secretManager });


        /**
         * 
         * FORUM LAMBDA
         */
        const WarmUpForumLambda = new Rule(this, 'WarmUpForumLambda', {
            schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
        });

        const ForumFunction = new NodejsFunction(this, `${props.Environment}forums`, {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(10),
            entry: "src/forums/index.ts",
            functionName: props.Environment + "-forums",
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
                FISLL_ASSETS_BUCKET: assetsBucket.bucketName,
                FISLL_STREAMING_BUCKET: streamingBucket.bucketName,
                PROFILE_DOMAIN: props.profileDomain,
                VIDEO_STREAMING_DISTRIBUTION_DOMAIN: props.streamingUrl,
                APP_SECRET_NAME: secretManager.secretName,
            },
        });
        secretManager.grantRead(ForumFunction);
        ForumFunction.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        ForumFunction.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );

        const uploadForumImageConverter = new NodejsFunction(this, "uploadForumImageConverter", {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(15),
            memorySize: 512,
            entry: "src/forums/uploadForumImageConverter.ts",
            functionName: props.Environment + "-uploadForumImageConverter",
            handler: "handler",
            layers: [sharedLayer],
            tracing: Tracing.ACTIVE,
            vpc,
            securityGroups: [existingRedisSG],
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
            },
            environment: {
                FISLL_STREAMING_BUCKET: streamingBucket.bucketName,
                APP_SECRET_NAME: secretManager.secretName,
            },
        });
        secretManager.grantRead(uploadForumImageConverter);
        uploadForumImageConverter.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        uploadForumImageConverter.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );

        WarmUpForumLambda.addTarget(new LambdaFunction(ForumFunction));
        assetsBucket.grantRead(uploadForumImageConverter);
        streamingBucket.grantReadWrite(uploadForumImageConverter);
        assetsBucket.addEventNotification(
            EventType.OBJECT_CREATED_PUT,
            new LambdaDestination(uploadForumImageConverter),
            {
                prefix: 'forum/',
            }
        );

        assetsBucket.addEventNotification(
            EventType.OBJECT_CREATED_PUT,
            new LambdaDestination(uploadForumImageConverter),
            {
                prefix: 'forum-reply/',
            }
        );

        ForumFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        uploadForumImageConverter.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        uploadForumImageConverter.addToRolePolicy(
            new PolicyStatement({
                actions: ['rekognition:*'],
                resources: ['*'],
                effect: Effect.ALLOW,
            })
        );

        uploadForumImageConverter.addToRolePolicy(
            new PolicyStatement({
                actions: ['s3:*Object', 's3:ListBucket', 's3:ListObjectsV2'],
                resources: [streamingBucket.bucketArn, streamingBucket.bucketArn + '/*'],
                effect: Effect.ALLOW,
            })
        );

        ForumFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [assetsBucket.bucketArn, assetsBucket.bucketArn + "/*"],
                effect: Effect.ALLOW,
            }),
        );
        ForumFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [streamingBucket.bucketArn, streamingBucket.bucketArn + "/*"],
                effect: Effect.ALLOW,
            })
        );

        const ForumDS: any = api.addLambdaDataSource(`${props.Environment}ForumDataSource`, ForumFunction);
        const adminForumDS = adminApi.addLambdaDataSource(`${props.Environment}AdminForumDataSource`, ForumFunction);
        ForumDS.createResolver("createForum", {
            typeName: "Mutation",
            fieldName: "createForum",
        });
        adminForumDS.createResolver("createForum", {
            typeName: "Mutation",
            fieldName: "createForum",
        });

        ForumDS.createResolver("getForums", {
            typeName: "Query",
            fieldName: "getForums",
        });
        adminForumDS.createResolver("getForums", {
            typeName: "Query",
            fieldName: "getForums",
        });

        ForumDS.createResolver("getForumDetailById", {
            typeName: "Query",
            fieldName: "getForumDetailById",
        });
        adminForumDS.createResolver("getForumDetailById", {
            typeName: "Query",
            fieldName: "getForumDetailById",
        });

        adminForumDS.createResolver("updateForum", {
            typeName: "Mutation",
            fieldName: "updateForum",
        });

        adminForumDS.createResolver("deleteForum", {
            typeName: "Mutation",
            fieldName: "deleteForum",
        });


        /**
         * 
         * FORUM META LAMBDA
         */
        createForumMetaLambda(this, { ...props, vpc, existingRedisSG, assetsBucket, streamingBucket, api, adminApi, sharedLayer, secretManager });
    }
}
