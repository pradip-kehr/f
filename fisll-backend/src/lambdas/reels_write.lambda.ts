import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule } from "aws-cdk-lib/aws-events";
import { Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, ManagedPolicy, PolicyStatement } from "aws-cdk-lib/aws-iam";

export const createReelsWriteLambda = (scope: Construct, props: any) => {
    const WarmUpReelsWriteLambda = new Rule(scope, 'WarmUpReelsWriteLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
    });

    // LAMBDA
    const reelsWriteLambda = new NodejsFunction(scope, 'reels-write-handler', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/reel/reel-write-index.ts",
        functionName: `${props.Environment}-reels-write`,
        handler: "handler",
        tracing: Tracing.ACTIVE,
        layers: [props.sharedLayer],
        vpc: props.vpc,
        securityGroups: [props.lambdaSG],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
            forceDockerBundling: false,
        },
        environment: {
            FISLL_ASSETS_BUCKET: props?.assetsBucketName,
            FISLL_VIDEO_BUCKET: props.uploadBucket.bucketName,
            FISLL_STREAMING_BUCKET: props.streamingBucket.bucketName,
            VIDEO_STREAMING_DISTRIBUTION_DOMAIN: props.streamingDistributionDomain,
            PROFILE_DOMAIN: props.profileDomain,
            REDIS_HOST: props?.redisHost,
            REDIS_PORT: props?.redisPort,
            REEL_LIKE_TABLE: props.ReelLikeTable.tableName,
            REEL_SHARE_TABLE: props.ReelShareTable.tableName,
            REEL_SAVE_TABLE: props.ReelSaveTable.tableName,
            DEEP_LINK_PREVIEW_URL: props?.deepLinkPreviewUrl,
            REEL_BACKGROUND_QUEUE_URL: props.backgroundQueue.queueUrl,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            GAMIFICATION_LEVEL_QUEUE_URL: props.gamificationLevelQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    /**
     * 
     * PERMISSIONS
     **/
    props.secret.grantRead(reelsWriteLambda);
    WarmUpReelsWriteLambda.addTarget(new LambdaFunction(reelsWriteLambda));

    reelsWriteLambda.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    reelsWriteLambda.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    reelsWriteLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    // DynamoDB Permissions
    reelsWriteLambda.addToRolePolicy(new PolicyStatement({
        actions: ['dynamodb:*'],
        resources: [props.ReelLikeTable.tableArn, `${props.ReelLikeTable.tableArn}/index/*`],
    }));
    reelsWriteLambda.addToRolePolicy(new PolicyStatement({
        actions: ['dynamodb:*'],
        resources: [props.ReelSaveTable.tableArn, `${props.ReelSaveTable.tableArn}/index/*`],
    }));
    props.table.grantReadWriteData(reelsWriteLambda);
    props.ReelShareTable.grantReadWriteData(reelsWriteLambda);
    props.ReelSaveTable.grantReadWriteData(reelsWriteLambda);

    // Queue Permissions
    props.backgroundQueue.grantSendMessages(reelsWriteLambda);
    props.customLogQueue.grantSendMessages(reelsWriteLambda);
    props.gamificationLevelQueue.grantSendMessages(reelsWriteLambda);

    // Encryption Permissions
    props.dynamoKey.grantEncryptDecrypt(reelsWriteLambda);

    // S3 Permissions
    reelsWriteLambda.addToRolePolicy(new PolicyStatement({
        actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
        resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
        effect: Effect.ALLOW,
    }));
    reelsWriteLambda.addToRolePolicy(new PolicyStatement({
        actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
        resources: [props.streamingBucket.bucketArn, props.streamingBucket.bucketArn + "/*"],
        effect: Effect.ALLOW,
    }));
    reelsWriteLambda.addToRolePolicy(new PolicyStatement({
        actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
        resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
        effect: Effect.ALLOW,
    }));

    /**
     * 
     * RESOLVERS
     **/
    const mds = props.api.addLambdaDataSource(
        `${props.Environment}MobileReelsWriteHandler`,
        reelsWriteLambda
    );
    const ads = props.adminApi.addLambdaDataSource(
        `${props.Environment}AdminReelsWriteHandler`,
        reelsWriteLambda
    );
    const mobileMutations = [
        "createReel",
        "deleteReelData",
        "updateReelVisibility",
    ];
    // not use in mobile or admin
    // "updateReelStatus",

    const mobileQueries = [
        "generateUploadVideoSignedUrl"
    ];

    mobileMutations.forEach(field =>
        mds.createResolver(field, { typeName: "Mutation", fieldName: field })
    );

    mobileQueries.forEach(field =>
        mds.createResolver(field, { typeName: "Query", fieldName: field })
    );
    const adminMutations = [
        "createReel",
        "updateReelData",
        "deleteReelData",
        "updateReelChallenge"
    ];

    const adminQueries = [
        "generateUploadVideoSignedUrl"
    ];

    adminMutations.forEach(field =>
        ads.createResolver(field, { typeName: "Mutation", fieldName: field })
    );

    adminQueries.forEach(field =>
        ads.createResolver(field, { typeName: "Query", fieldName: field })
    );
}
