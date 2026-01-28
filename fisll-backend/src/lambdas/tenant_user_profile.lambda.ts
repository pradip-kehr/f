import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createTenantUserProfileLambda = (scope: Construct, props: any) => {
    const WarmUpTenantUserProfileLambda = new Rule(scope, 'WarmUpTenantUserProfileLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const handler = new NodejsFunction(scope, "tenantUserProfile", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 256,
        entry: "src/tenantUser/tenant-user-profile-index.ts",
        functionName: `${props.Environment}-tenantUserProfile`,
        handler: "handler",
        role: props.lambdaRole,
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        layers: [props.sharedLayer],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
            forceDockerBundling: false,
        },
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
            USER_LOG_ACTIVITY_TABLE_NAME: props.userLogActivityTable.tableName,
        },
    });

    props.secret.grantRead(handler);
    props.gamificationSettingTable.grantReadWriteData(handler);
    props.userLogActivityTable.grantReadWriteData(handler);
    WarmUpTenantUserProfileLambda.addTarget(new LambdaFunction(handler));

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
            actions: ['rekognition:*'],
            resources: ['*'],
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

    const mobileDataSource = props.api.addLambdaDataSource(`${props.Environment}TenantUserProfileDS`, handler);
    const adminDataSource = props.adminApi.addLambdaDataSource(`${props.Environment}AdminTenantUserProfileDS`, handler);

    const mobileQueries = [
        "getProfileImageUploadStatus",
        "getSuggestionUsers"
    ];
    const mobileMutations = [
        "uploadUserProfileImage",
        "checkValidDisplayname",
        "updateFCMToken"
    ];
    mobileQueries.forEach((query) => {
        mobileDataSource.createResolver(`${query}Resolver`, { typeName: "Query", fieldName: query });
    });

    mobileMutations.forEach((mutation) => {
        mobileDataSource.createResolver(`${mutation}Resolver`, { typeName: "Mutation", fieldName: mutation });
    });
    const adminMutations = [
        "uploadUserProfileImage",
    ];
    adminMutations.forEach((mutation) => {
        adminDataSource.createResolver(`${mutation}Resolver`, { typeName: "Mutation", fieldName: mutation });
    });
    return handler;
};
