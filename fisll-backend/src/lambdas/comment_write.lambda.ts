import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";

export const createCommentWriteLambda = (scope: Construct, props: any) => {
    const WarmUpCommentWriteLambda = new Rule(scope, 'WarmUpCommentWriteLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const commentWriteHandler = new NodejsFunction(scope, 'comment-write', {
        timeout: Duration.minutes(15),
        memorySize: 512,
        runtime: Runtime.NODEJS_20_X,
        entry: "src/comment/comment-write-index.ts",
        functionName: props.Environment + "-comment-write",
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

    props.secret.grantRead(commentWriteHandler);
    commentWriteHandler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    commentWriteHandler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    WarmUpCommentWriteLambda.addTarget(new LambdaFunction(commentWriteHandler));
    props.ReelCommentTable.grantReadWriteData(commentWriteHandler);
    props.dynamoKey.grantEncryptDecrypt(commentWriteHandler);
    props.CommentLikeTable.grantReadWriteData(commentWriteHandler);
    props.customLogQueue.grantSendMessages(commentWriteHandler);
    props.gamificationLevelQueue.grantSendMessages(commentWriteHandler);

    commentWriteHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ['dynamodb:*'],
            resources: [
                props.CommentLikeTable.tableArn,
                `${props.CommentLikeTable.tableArn}/index/*`,
            ],
        })
    );
    commentWriteHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ['dynamodb:*'],
            resources: [
                props.ReelCommentTable.tableArn,
                `${props.ReelCommentTable.tableArn}/index/*`,
            ],
        })
    );
    commentWriteHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    )

    commentWriteHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    const mds = props.api.addLambdaDataSource(`${props?.Environment}MobilecommentWriteHandler`, commentWriteHandler);
    const ads = props.adminApi.addLambdaDataSource(`${props?.Environment}AdmincommentWriteHandler`, commentWriteHandler);
    const mobileMutations = [
        "createComment",
        "deleteComment",
        // "insertBatchComments",
        "commentLike"
    ];
    // not use in mobile or admin
    // "updateComment",

    mobileMutations.forEach(field => mds.createResolver(field, { typeName: "Mutation", fieldName: field }));

    const adminMutations = [
        "deleteComment",
    ];
    adminMutations.forEach(field => ads.createResolver(field, { typeName: "Mutation", fieldName: field }));

    return commentWriteHandler;
}
