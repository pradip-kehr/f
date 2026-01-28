import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createTenantUserReferralLambda = (scope: Construct, props: any) => {
    const WarmUpTenantUserReferralLambda = new Rule(scope, 'WarmUpTenantUserReferralLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const handler = new NodejsFunction(scope, "tenantUserReferral", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 256,
        entry: "src/tenantUser/tenant-user-referral-index.ts",
        functionName: `${props.Environment}-tenantUserReferral`,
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
    WarmUpTenantUserReferralLambda.addTarget(new LambdaFunction(handler));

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

    const mobileDataSource = props.api.addLambdaDataSource(`${props.Environment}TenantUserReferralDS`, handler);
    const adminDataSource = props.adminApi.addLambdaDataSource(`${props.Environment}AdminTenantUserReferralDS`, handler);

    const mobileQueries = [
        "generateRefferalCode",
        "getuserReferrals",
        "getUserXpPointsHistory",
    ];

    mobileQueries.forEach((query) => {
        mobileDataSource.createResolver(`${query}Resolver`, { typeName: "Query", fieldName: query });
    });
    const adminQueries = [
        "getUserXpPointsHistoryAdmin"
    ];
    adminQueries.forEach((query) => {
        adminDataSource.createResolver(`${query}Resolver`, { typeName: "Query", fieldName: query });
    });
    return handler;
};
