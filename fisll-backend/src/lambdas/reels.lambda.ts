import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule } from "aws-cdk-lib/aws-events";
import { Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, ManagedPolicy, PolicyStatement } from "aws-cdk-lib/aws-iam";

export const createReelsLambda = (scope: Construct, props: any) => {
    const WarmUpReelsLambda = new Rule(scope, 'WarmUpReelsLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
    });

    // LAMBDA
    const reelsHandler = new NodejsFunction(scope, 'reels', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/reel/index.ts",
        functionName: scope.node.id + "-reels",
        handler: "handler",
        tracing: Tracing.ACTIVE,
        layers: [props.sharedLayer],
        vpc: props.vpc,
        securityGroups: [props.lambdaSG],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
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
    props.secret.grantRead(reelsHandler);
    WarmUpReelsLambda.addTarget(new LambdaFunction(reelsHandler));

    reelsHandler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    reelsHandler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    reelsHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    // DynamoDB Permissions
    reelsHandler.addToRolePolicy(new PolicyStatement({
        actions: ['dynamodb:*'],
        resources: [props.ReelLikeTable.tableArn, `${props.ReelLikeTable.tableArn}/index/*`],
    }));
    reelsHandler.addToRolePolicy(new PolicyStatement({
        actions: ['dynamodb:*'],
        resources: [props.ReelSaveTable.tableArn, `${props.ReelSaveTable.tableArn}/index/*`],
    }));
    props.table.grantReadWriteData(reelsHandler);
    props.ReelShareTable.grantReadWriteData(reelsHandler);
    props.ReelSaveTable.grantReadWriteData(reelsHandler);

    // Queue Permissions
    props.backgroundQueue.grantSendMessages(reelsHandler);
    props.customLogQueue.grantSendMessages(reelsHandler);
    props.gamificationLevelQueue.grantSendMessages(reelsHandler);

    // Encryption Permissions
    props.dynamoKey.grantEncryptDecrypt(reelsHandler);

    // S3 Permissions
    reelsHandler.addToRolePolicy(new PolicyStatement({
        actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
        resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
        effect: Effect.ALLOW,
    }));
    reelsHandler.addToRolePolicy(new PolicyStatement({
        actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
        resources: [props.streamingBucket.bucketArn, props.streamingBucket.bucketArn + "/*"],
        effect: Effect.ALLOW,
    }));
    reelsHandler.addToRolePolicy(new PolicyStatement({
        actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
        resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
        effect: Effect.ALLOW,
    }));

    /**
     * 
     * RESOLVERS
     **/
    const adminDataSource = props.adminApi.addLambdaDataSource(
        `${props.Environment}AdminReelsHandler`,
        reelsHandler
    );
    const mobileDataSource = props.api.addLambdaDataSource(
        `${props.Environment}MobileReelsHandler`,
        reelsHandler
    );
    const adminQueries = [
        "getReelsDataAdmin",
        "getReelsWithoutChallenge",
        "getReelsByTags",
        "getReelDetailById"
    ];

    adminQueries.forEach(field =>
        adminDataSource.createResolver(field, { typeName: "Query", fieldName: field })
    );
    const mobileQueries = [
        "getReels",
        "getSavedReels",
        "getUserReels",
        "getReelDetailById"
    ];

    mobileQueries.forEach(field =>
        mobileDataSource.createResolver(field, { typeName: "Query", fieldName: field })
    );
    return reelsHandler;
}
