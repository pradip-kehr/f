import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Queue } from "aws-cdk-lib/aws-sqs";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";

export const createGamificationLambda = (scope: Construct, props: any) => {
    const GamiFicationLevelQueue = new Queue(scope, 'gamiFicationLevelQueue', {
        queueName: `${props.Environment}-gamiFicationLevelQueue`,
        visibilityTimeout: Duration.seconds(960),
    });

    const gamificationLevelBackgroundWorkerFn = new NodejsFunction(scope, 'gamification-level-background-worker', {
        runtime: Runtime.NODEJS_20_X,
        handler: 'handler',
        timeout: Duration.minutes(15),
        memorySize: 256,
        functionName: `${props.Environment}-gamification-level-background-worker`,
        entry: 'src/gamification/gamificationLevelBackgroundWorker.ts',
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.lambdaSG],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            GAMIFICATION_LEVEL_QUEUE_URL: GamiFicationLevelQueue.queueUrl,
            REEL_LIKE_TABLE: props.ReelLikeTable.tableName,
            REEL_VIEWS_TABLE: props.ReelViewTable.tableName,
            REEL_COMMENT_TABLE: props.ReelCommentTable.tableName,
            REEL_SHARE_TABLE: props.ReelShareTable.tableName,
            NOTIFICATION_RULES_TABLE: props.NotificationTable.tableName,
            GAMIFICATION_SETTING_TABLE_NAME: props.GamificationSettingTable.tableName,
            APP_SECRET_NAME: props.secret.secretName,
        }
    });

    props.secret.grantRead(gamificationLevelBackgroundWorkerFn);

    gamificationLevelBackgroundWorkerFn.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    gamificationLevelBackgroundWorkerFn.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    GamiFicationLevelQueue.grantSendMessages(gamificationLevelBackgroundWorkerFn);
    gamificationLevelBackgroundWorkerFn.addEventSource(new SqsEventSource(GamiFicationLevelQueue));

    gamificationLevelBackgroundWorkerFn.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    props.NotificationTable.grantReadWriteData(gamificationLevelBackgroundWorkerFn);
    props.ReelLikeTable.grantReadWriteData(gamificationLevelBackgroundWorkerFn);
    props.ReelViewTable.grantReadWriteData(gamificationLevelBackgroundWorkerFn);
    props.ReelCommentTable.grantReadWriteData(gamificationLevelBackgroundWorkerFn);
    props.ReelShareTable.grantReadWriteData(gamificationLevelBackgroundWorkerFn);
    props.GamificationSettingTable.grantReadWriteData(gamificationLevelBackgroundWorkerFn);
    props.dynamoKey.grantEncryptDecrypt(gamificationLevelBackgroundWorkerFn);

    // DynamoDB Index Permissions
    gamificationLevelBackgroundWorkerFn.addToRolePolicy(
        new PolicyStatement({
            actions: ['dynamodb:*'],
            resources: [
                props.ReelLikeTable.tableArn,
                `${props.ReelLikeTable.tableArn}/index/*`,
            ],
        })
    );
    gamificationLevelBackgroundWorkerFn.addToRolePolicy(
        new PolicyStatement({
            actions: ['dynamodb:*'],
            resources: [
                props.ReelCommentTable.tableArn,
                `${props.ReelCommentTable.tableArn}/index/*`,
            ],
        })
    );
    gamificationLevelBackgroundWorkerFn.addToRolePolicy(
        new PolicyStatement({
            actions: ['dynamodb:*'],
            resources: [
                props.ReelShareTable.tableArn,
                `${props.ReelShareTable.tableArn}/index/*`,
            ],
        })
    );

    gamificationLevelBackgroundWorkerFn.addToRolePolicy(
        new PolicyStatement(
            {
                actions: ["dynamodb:*"],
                resources: [`arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/*/index/*`],
                effect: Effect.ALLOW
            }
        )
    );

    return gamificationLevelBackgroundWorkerFn;
}
