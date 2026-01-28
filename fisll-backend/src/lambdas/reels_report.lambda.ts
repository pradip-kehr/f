import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule } from "aws-cdk-lib/aws-events";
import { Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, ManagedPolicy, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { SubnetType } from "aws-cdk-lib/aws-ec2";

export const createReelsReportLambda = (scope: Construct, props: any) => {
    const WarmUpReelsReportLambda = new Rule(scope, 'WarmUpReelsReportLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
    });

    // LAMBDA
    const reelsReportLambda = new NodejsFunction(scope, 'reels-report-handler', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/reel/reel-report-index.ts",
        functionName: `${props.Environment}-reels-report`,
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
    props.secret.grantRead(reelsReportLambda);
    WarmUpReelsReportLambda.addTarget(new LambdaFunction(reelsReportLambda));

    reelsReportLambda.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    reelsReportLambda.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    reelsReportLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    // DynamoDB Permissions
    reelsReportLambda.addToRolePolicy(new PolicyStatement({
        actions: ['dynamodb:*'],
        resources: [props.ReelLikeTable.tableArn, `${props.ReelLikeTable.tableArn}/index/*`],
    }));
    reelsReportLambda.addToRolePolicy(new PolicyStatement({
        actions: ['dynamodb:*'],
        resources: [props.ReelSaveTable.tableArn, `${props.ReelSaveTable.tableArn}/index/*`],
    }));
    props.table.grantReadWriteData(reelsReportLambda);
    props.ReelShareTable.grantReadWriteData(reelsReportLambda);
    props.ReelSaveTable.grantReadWriteData(reelsReportLambda);

    // Queue Permissions
    props.backgroundQueue.grantSendMessages(reelsReportLambda);
    props.customLogQueue.grantSendMessages(reelsReportLambda);
    props.gamificationLevelQueue.grantSendMessages(reelsReportLambda);

    // Encryption Permissions
    props.dynamoKey.grantEncryptDecrypt(reelsReportLambda);

    // S3 Permissions
    reelsReportLambda.addToRolePolicy(new PolicyStatement({
        actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
        resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
        effect: Effect.ALLOW,
    }));
    reelsReportLambda.addToRolePolicy(new PolicyStatement({
        actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
        resources: [props.streamingBucket.bucketArn, props.streamingBucket.bucketArn + "/*"],
        effect: Effect.ALLOW,
    }));
    reelsReportLambda.addToRolePolicy(new PolicyStatement({
        actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
        resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
        effect: Effect.ALLOW,
    }));

    /**
     * 
     * RESOLVERS
     **/
    const mds = props.api.addLambdaDataSource(
        `${props.Environment}MobileReelsReportHandler`,
        reelsReportLambda
    );
    const ads = props.adminApi.addLambdaDataSource(
        `${props.Environment}AdminReelsReportHandler`,
        reelsReportLambda
    );
    const mutations = [
        "createReelReport"
    ];


    mutations.forEach(field =>
        mds.createResolver(field, { typeName: "Mutation", fieldName: field })
    );
    const adminQueries = [
        "getReelReport"
    ];
    adminQueries.forEach(field =>
        ads.createResolver(field, { typeName: "Query", fieldName: field })
    );
}
