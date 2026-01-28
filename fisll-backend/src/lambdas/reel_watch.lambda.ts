import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Queue } from "aws-cdk-lib/aws-sqs";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";

export const createReelWatchLambda = (scope: Construct, props: any) => {
    const WarmUpReelsWatchLambda = new Rule(scope, 'WarmUpReelsWatchLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const reelWatchBackgroundQueue = new Queue(scope, 'BackgroundQueueReelsWatch', {
        visibilityTimeout: Duration.seconds(960),
    });

    const ReelsWatchLambdaFunction = new NodejsFunction(scope, 'ReelsWatchLambdaFunction', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 256,
        entry: "src/reelsWatch/index.ts",
        functionName: props.Environment + "-reels-watch",
        handler: "handler",
        vpc: props.vpc,
        securityGroups: [props.lambdaSG],
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            REELS_WATCH_BACKGROUND_QUEUE_URL: reelWatchBackgroundQueue.queueUrl,
            REDIS_HOST: props?.redisHost,
            REDIS_PORT: props?.redisPort,
            DYNAMODB_REELS_VIEW_TABLE_NAME: props.ReelViewTable.tableName,
            REEL_LIKE_TABLE: props.ReelLikeTable.tableName,
            REEL_SAVE_TABLE: props.ReelSaveTable.tableName,
            PROFILE_DOMAIN: props.profileDomain,
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    props.secret.grantRead(ReelsWatchLambdaFunction);
    ReelsWatchLambdaFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    ReelsWatchLambdaFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    props.ReelViewTable.grantReadWriteData(ReelsWatchLambdaFunction);
    reelWatchBackgroundQueue.grantSendMessages(ReelsWatchLambdaFunction);
    WarmUpReelsWatchLambda.addTarget(new LambdaFunction(ReelsWatchLambdaFunction));

    props.ReelLikeTable.grantReadWriteData(ReelsWatchLambdaFunction);
    props.ReelSaveTable.grantReadWriteData(ReelsWatchLambdaFunction);

    const ReelsWatchbackgroundWorkerFn = new NodejsFunction(scope, 'reels-watch-background-worker', {
        runtime: Runtime.NODEJS_20_X,
        handler: 'handler',
        timeout: Duration.minutes(15),
        memorySize: 256,
        functionName: `${props.Environment}-reels-watch-background-worker`,
        entry: 'src/reelsWatch/reelsBackgroundWorker.ts',
        vpc: props.vpc,
        securityGroups: [props.lambdaSG],
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            REDIS_HOST: props?.redisHost,
            REDIS_PORT: props?.redisPort,
            DYNAMODB_REELS_VIEW_TABLE_NAME: props.ReelViewTable.tableName,
            GAMIFICATION_LEVEL_QUEUE_URL: props.gamificationLevelQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName,
        }
    });

    props.secret.grantRead(ReelsWatchbackgroundWorkerFn);
    ReelsWatchbackgroundWorkerFn.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    ReelsWatchbackgroundWorkerFn.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    ReelsWatchbackgroundWorkerFn.addEventSource(new SqsEventSource(reelWatchBackgroundQueue, {
        batchSize: 1,
        maxBatchingWindow: Duration.seconds(10),
    }));
    props.gamificationLevelQueue.grantSendMessages(ReelsWatchbackgroundWorkerFn);
    props.dynamoKey.grantEncryptDecrypt(ReelsWatchbackgroundWorkerFn);
    props.ReelViewTable.grantReadWriteData(ReelsWatchbackgroundWorkerFn);

    ReelsWatchbackgroundWorkerFn.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    ReelsWatchbackgroundWorkerFn.addToRolePolicy(
        new PolicyStatement(
            {
                actions: ["dynamodb:*"],
                resources: [props.ReelViewTable.tableArn],
                effect: Effect.ALLOW
            }
        )
    )

    ReelsWatchLambdaFunction.addToRolePolicy(
        new PolicyStatement(
            {
                actions: ["dynamodb:*"],
                resources: [props.ReelViewTable.tableArn],
                effect: Effect.ALLOW
            }
        )
    );

    ReelsWatchLambdaFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    ReelsWatchLambdaFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    const mds = props.api.addLambdaDataSource(`${props.Environment}ReelsWatchDataSource`, ReelsWatchLambdaFunction);

    mds.createResolver("reelsWatch", {
        typeName: "Mutation",
        fieldName: "reelsWatch",
    });
    // not use in mobile or admin
    // mds.createResolver("getPreviouslyWatchedReels", {
    //     typeName: "Query",
    //     fieldName: "getPreviouslyWatchedReels",
    // });

    return ReelsWatchLambdaFunction;
}
