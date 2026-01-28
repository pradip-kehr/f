import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createTenantUserRemoveLambda = (scope: Construct, props: any) => {
    const WarmUpTenantUserRemoveLambda = new Rule(scope, 'WarmUpTenantUserRemoveLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const handler = new NodejsFunction(scope, "TenantUserRemove", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 256,
        entry: "src/tenantUser/tenant-user-remove-index.ts",
        functionName: `${props.Environment}-tenantUserRemove`,
        handler: "handler",
        role: props.lambdaRole,
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        environment: {
            ENVIROMENT: props.Environment,
            USER_POOL: props.userPool,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName,
            USER_LOG_ACTIVITY_TABLE_NAME: props.userLogActivityTable.tableName,
            GAME_SHARE_TABLE: props.gameShareTable.tableName,
            REEL_LIKE_TABLE: props.reelLikeTable.tableName,
            REEL_SAVE_TABLE: props.reelSaveTable.tableName,
            REEL_SHARE_TABLE: props.reelShareTable.tableName,
            REEL_VIEWS_TABLE: props.reelViewTable.tableName,
            REEL_COMMENT_TABLE: props.reelCommentTable.tableName,
            COMMENT_LIKE_TABLE: props.commentLikeTable.tableName,
            NOTIFICATIONS_TABLE_NAME: props.notificationsTable.tableName,
        },
        layers: [props.sharedLayer],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
            forceDockerBundling: false,
        },
    });

    props.secret.grantRead(handler);
    props.gamificationSettingTable.grantReadWriteData(handler);
    props.backgroundQueue.grantSendMessages(handler);
    props.customLogQueue.grantSendMessages(handler);
    props.userLogActivityTable.grantReadWriteData(handler);
    WarmUpTenantUserRemoveLambda.addTarget(new LambdaFunction(handler));

    handler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.assetsBucket.bucketArn, props.assetsBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        })
    );

    handler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    handler.addToRolePolicy(
        new PolicyStatement({
            actions: [
                "cognito-idp:adminAddUserToGroup",
                "cognito-idp:AdminCreateUser",
                "cognito-idp:AdminUpdateUserAttributes",
                "cognito-idp:AdminDisableUser",
                "cognito-idp:AdminEnableUser",
                "cognito-idp:ListUsers",
            ],
            resources: [
                `arn:aws:cognito-idp:${props.env?.region}:${props.env?.account}:userpool/${props.userPool}`,
            ],
            effect: Effect.ALLOW,
        })
    );

    handler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    handler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    const adminDataSource = props.adminApi.addLambdaDataSource(`${props.Environment}AdminTenantUserRemoveDS`, handler);
    adminDataSource.createResolver('deleteUserCompletely', { typeName: "Mutation", fieldName: 'deleteUserCompletely' });


    return handler;
};
