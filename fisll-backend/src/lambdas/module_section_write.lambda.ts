import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";

export const createModuleSectionWriteLambda = (scope: Construct, props: any) => {
    const warmupModuleSectionWrite = new Rule(scope, 'WarmUpModuleSectionWrite', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const moduleSectionWriteHandler = new NodejsFunction(scope, 'moduleSectionWrite', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/moduleSection/module-section-write-index.ts",
        functionName: `${props.Environment}-module-section-write`,
        handler: "handler",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            PROFILE_DOMAIN: props.profileDomain,
            FISLL_VIDEO_BUCKET: props.uploadBucket.bucketName,
            FISLL_STREAMING_BUCKET: props.streamingBucket.bucketName,
            VIDEO_STREAMING_DISTRIBUTION_DOMAIN: props.streamingURL,
            NOTIFICATIONS_TABLE_NAME: props.notification_table.tableName,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            GAMIFICATION_LEVEL_QUEUE_URL: props.gamificationLevelQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    warmupModuleSectionWrite.addTarget(new LambdaFunction(moduleSectionWriteHandler));

    props.secret.grantRead(moduleSectionWriteHandler);
    props.gamificationLevelQueue.grantSendMessages(moduleSectionWriteHandler);
    props.dynamoKey.grantEncryptDecrypt(moduleSectionWriteHandler);

    moduleSectionWriteHandler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    moduleSectionWriteHandler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );
    props.customLogQueue.grantSendMessages(moduleSectionWriteHandler);
    props.notification_table.grantReadWriteData(moduleSectionWriteHandler);

    moduleSectionWriteHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        }),
    );
    moduleSectionWriteHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.streamingBucket.bucketArn, props.streamingBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        })
    );

    moduleSectionWriteHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    )
    moduleSectionWriteHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    const adminModuleSectionWriteAPI = props.adminApi.addLambdaDataSource(`${props?.Environment}AdminmoduleSectionWriteHandler`, moduleSectionWriteHandler);

    const mutations = [
        "createModuleSection",
        "updateModuleSection",
        "deleteModuleSection",
        "approveCourseTask"
    ];

    mutations.forEach(mutation => {
        adminModuleSectionWriteAPI.createResolver(mutation, { typeName: "Mutation", fieldName: mutation, });
    });

    return moduleSectionWriteHandler;
}
