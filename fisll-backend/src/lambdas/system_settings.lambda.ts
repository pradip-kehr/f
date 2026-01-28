import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createSystemSettingsLambda = (scope: Construct, props: any) => {
    const WarmUpSystemSettingsLambda = new Rule(scope, 'WarmUpSystemSettingsLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const systemSettingsLambda = new NodejsFunction(scope, "SystemSettings", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 256,
        entry: "src/systemSettings/index.ts",
        tracing: Tracing.ACTIVE,
        functionName: `${props.Environment}-system-settings`,
        layers: [props.sharedLayer],
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            APP_SECRET_NAME: props.secret.secretName,
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            VIDEO_STREAMING_DISTRIBUTION_DOMAIN: props.streamingURL,
            PROFILE_DOMAIN: props.profileDomain,
        },
    });

    props.secret.grantRead(systemSettingsLambda);

    systemSettingsLambda.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    systemSettingsLambda.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    WarmUpSystemSettingsLambda.addTarget(new LambdaFunction(systemSettingsLambda));
    systemSettingsLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [
                `arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`,
            ],
            effect: Effect.ALLOW,
        })
    );

    systemSettingsLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );
    props.customLogQueue.grantSendMessages(systemSettingsLambda);

    const adminSystemSettingsDS = props.adminApi.addLambdaDataSource(
        `${props.Environment}AdminSystemSettingsDataSource`,
        systemSettingsLambda
    );

    const queries = ["getSystemSettingsLevels"];
    const mutations = [
        "addSystemSettingsLevel",
        "updateSystemSettingsLevels",
        "deleteSystemSettingsLevels",
        "uploadSystemSettingsImages"
    ];

    queries.forEach((query) => {
        adminSystemSettingsDS.createResolver(query, { typeName: "Query", fieldName: query });
    });

    mutations.forEach((mutation) => {
        adminSystemSettingsDS.createResolver(mutation, { typeName: "Mutation", fieldName: mutation });
    });

    return systemSettingsLambda;
};
