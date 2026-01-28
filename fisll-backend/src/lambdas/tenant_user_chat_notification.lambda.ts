import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createTenantUserChatNotificationLambda = (scope: Construct, props: any) => {
    const WarmUpTenantUserChatNotificationLambda = new Rule(scope, 'WarmUpTenantUserChatNotificationLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const handler = new NodejsFunction(scope, "tenantUserChatNotification", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 256,
        entry: "src/tenantUser/tenant-user-chat-notification-index.ts",
        functionName: `${props.Environment}-tenantUserChatNotification`,
        handler: "handler",
        role: props.lambdaRole,
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        environment: {
            ENVIROMENT: props.Environment,
            USER_POOL: props.userPool,
            FISLL_ASSETS_BUCKET: props.assetsBucket.bucketName,
            FISLL_ASSETS_BUCKET_URL: props.assetsDistributionDomain,
            PROFILE_DOMAIN: props.profileDomain,
            DEEP_LINK_PREVIEW_URL: props.deepLinkPreviewUrl,
            REFERRAL_CHECK_BACKGROUND_QUEUE_URL: props.backgroundQueue.queueUrl,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            GAMIFICATION_SETTING_TABLE_NAME: props.gamificationSettingTable.tableName,
            APP_SECRET_NAME: props.secret.secretName,
        },
        layers: [props.sharedLayer],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
            forceDockerBundling: false,
        },
    });

    props.secret.grantRead(handler);
    props.gamificationSettingTable.grantReadWriteData(handler);
    props.customLogQueue.grantSendMessages(handler);
    WarmUpTenantUserChatNotificationLambda.addTarget(new LambdaFunction(handler));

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

    const mobileDataSource = props.api.addLambdaDataSource(`${props.Environment}TenantUserChatNotificationDS`, handler);
    const adminDataSource = props.adminApi.addLambdaDataSource(`${props.Environment}AdminTenantUserChatNotificationDS`, handler);

    const mobileQueries = [
        "getUserChatToken",
        "getAgoraGroupAndChat"
    ];
    // not use in mobile or admin
    // "getAgoraChatUsers",
    // const mutations = ["sendNotifications"];

    mobileQueries.forEach((query) => {
        mobileDataSource.createResolver(`${query}Resolver`, { typeName: "Query", fieldName: query });
    });

    // mutations.forEach((mutation) => {
    //     mobileDataSource.createResolver(`${mutation}Resolver`, { typeName: "Mutation", fieldName: mutation });
    // });
    const adminQueries = [
        "getUserChatToken",
        "getUserAchievementsFromAdmin",
    ];

    adminQueries.forEach((query) => {
        adminDataSource.createResolver(`${query}Resolver`, { typeName: "Query", fieldName: query });
    });

    return handler;
};
