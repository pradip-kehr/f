import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";

export const createReelLikeLambda = (scope: Construct, props: any) => {
    const WarmUpLike = new Rule(scope, 'WarmUpLike', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const likeHandler = new NodejsFunction(scope, 'likes', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/like/index.ts",
        functionName: props.Environment + "-likes",
        vpc: props.vpc,
        securityGroups: [props.lambdaSG],
        tracing: Tracing.ACTIVE,
        handler: "handler",
        layers: [props.sharedLayer],
        environment: {
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            PROFILE_DOMAIN: props?.profileDomain,
            REEL_LIKE_TABLE: props.ReelLikeTable.tableName,
            REDIS_HOST: props?.redisHost,
            REDIS_PORT: props?.redisPort,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            GAMIFICATION_LEVEL_QUEUE_URL: props.gamificationLevelQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    props.secret.grantRead(likeHandler);

    likeHandler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    likeHandler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    likeHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ['dynamodb:*'],
            resources: [
                props.ReelLikeTable.tableArn,
                `${props.ReelLikeTable.tableArn}/index/*`,
            ],
        })
    );

    WarmUpLike.addTarget(new LambdaFunction(likeHandler));
    props.customLogQueue.grantSendMessages(likeHandler);
    props.gamificationLevelQueue.grantSendMessages(likeHandler);
    props.ReelLikeTable.grantReadWriteData(likeHandler);
    props.dynamoKey.grantEncryptDecrypt(likeHandler);

    likeHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    likeHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    const mds = props.api.addLambdaDataSource(`${props?.Environment}MobilelikeHandler`, likeHandler);
    const ads = props.adminApi.addLambdaDataSource(`${props?.Environment}AdminlikeHandler`, likeHandler);
    mds.createResolver("likeReel", {
        typeName: "Mutation",
        fieldName: "likeReel",
    });
    ads.createResolver("getReelLikes", {
        typeName: "Query",
        fieldName: "getReelLikes",
    });
    ads.createResolver("getUserLikeHistory", {
        typeName: "Query",
        fieldName: "getUserLikeHistory",
    });

    return likeHandler;
}
