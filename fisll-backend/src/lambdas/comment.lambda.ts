import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";

export const createCommentLambda = (scope: Construct, props: any) => {
    const WarmUpCommentLambda = new Rule(scope, 'WarmUpCommentLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const commentHandler = new NodejsFunction(scope, 'comment', {
        timeout: Duration.minutes(15),
        memorySize: 512,
        runtime: Runtime.NODEJS_20_X,
        entry: "src/comment/index.ts",
        functionName: props.Environment + "-comment",
        handler: "handler",
        vpc: props.vpc,
        securityGroups: [props.lambdaSG],
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            COMMENT_TABLE: props.ReelCommentTable.tableName,
            COMMENT_LIKE_TABLE: props.CommentLikeTable.tableName,
            REDIS_HOST: props?.redisHost,
            REDIS_PORT: props?.redisPort,
            PROFILE_DOMAIN: props.profileDomain,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            GAMIFICATION_LEVEL_QUEUE_URL: props.gamificationLevelQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    props.secret.grantRead(commentHandler);
    commentHandler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    commentHandler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    WarmUpCommentLambda.addTarget(new LambdaFunction(commentHandler));
    props.ReelCommentTable.grantReadWriteData(commentHandler);
    props.dynamoKey.grantEncryptDecrypt(commentHandler);
    props.CommentLikeTable.grantReadWriteData(commentHandler);
    props.customLogQueue.grantSendMessages(commentHandler);
    props.gamificationLevelQueue.grantSendMessages(commentHandler);

    commentHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ['dynamodb:*'],
            resources: [
                props.CommentLikeTable.tableArn,
                `${props.CommentLikeTable.tableArn}/index/*`,
            ],
        })
    );
    commentHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ['dynamodb:*'],
            resources: [
                props.ReelCommentTable.tableArn,
                `${props.ReelCommentTable.tableArn}/index/*`,
            ],
        })
    );
    commentHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    )

    commentHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    const mds = props.api.addLambdaDataSource(`${props?.Environment}MobilecommentHandler`, commentHandler);
    const ads = props.adminApi.addLambdaDataSource(`${props?.Environment}AdmincommentHandler`, commentHandler);
    const mobileQueries = [
        "getComments",
        "getCommentsData",
        "getCommentReplies",
        "getCommentRepliesData",
    ];

    mobileQueries.forEach(field => mds.createResolver(field, { typeName: "Query", fieldName: field }));
    const adminQueries = [
        "getCommentsData",
        "getCommentRepliesData",
        "userCommentHistory"
    ];

    adminQueries.forEach(field => ads.createResolver(field, { typeName: "Query", fieldName: field }));
    return commentHandler;
}
