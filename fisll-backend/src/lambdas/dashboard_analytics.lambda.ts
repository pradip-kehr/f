import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { LogGroup } from "aws-cdk-lib/aws-logs";

export const createDashboardAnalyticsLambda = (scope: Construct, props: any) => {
    const warmup = new Rule(scope, 'WarmUpDashboardAnalytics', {
        schedule: Schedule.rate(Duration.minutes(1)),
    });

    const centralizeLogsArn = `/centralized/${props.Environment}/app/eventlogs`;
    const importedLogGroup = LogGroup.fromLogGroupArn(
        scope,
        "ImportedLogGroupDashboardAnalytics",
        `arn:aws:logs:${props.env?.region}:${props.env?.account}:log-group:${centralizeLogsArn}:*`
    );

    const handler = new NodejsFunction(scope, 'DashboardAnalyticsHandler', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 256,
        entry: "src/dashboard/dashboard-analytics-index.ts",
        functionName: `${props.Environment}-dashboard-analytics`,
        handler: "handler",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: { externalModules: ['sequelize', 'pg', 'pg-hstore'] },
        environment: {
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            PROFILE_DOMAIN: props.profileDomain,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName,
            LOG_GROUP_NAME: centralizeLogsArn,
        },
    });

    warmup.addTarget(new LambdaFunction(handler));
    props.secret.grantRead(handler);
    props.dynamoKey.grantEncryptDecrypt(handler);
    handler.addToRolePolicy(new PolicyStatement({ actions: ['xray:PutTraceSegments', 'xray:PutTelemetryRecords'], resources: ['*'] }));
    handler.role?.addManagedPolicy(ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'));
    props.customLogQueue.grantSendMessages(handler);

    handler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [
                `arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`,
            ],
            effect: Effect.ALLOW,
        })
    );
    importedLogGroup.grantWrite(handler);
    handler.addToRolePolicy(new PolicyStatement({
        actions: ["logs:CreateLogStream", "logs:PutLogEvents"],
        resources: [`arn:aws:logs:${props.env?.region}:${props.env?.account}:log-group:${centralizeLogsArn}:*`],
    }));
    handler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props?.Environment}-fisll-assets`,
                `arn:aws:s3:::${props?.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    const adminDataSource = props.adminApi.addLambdaDataSource(`${props.Environment}AdminDashboardAnalyticsDS`, handler);
    const queries = [
        "getNewReels",
        "getTopCourseSubscribers",
        "getTopHashtag"
    ];
    queries.forEach(q => adminDataSource.createResolver(`${q}Resolver`, { typeName: "Query", fieldName: q }));

    return handler;
};
