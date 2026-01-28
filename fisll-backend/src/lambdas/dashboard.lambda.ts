import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { LogGroup } from "aws-cdk-lib/aws-logs";

export const createDashboardLambda = (scope: Construct, props: any) => {
    const WarmUpDashboard = new Rule(scope, 'WarmUpDashboard', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
    });

    const centralizeLogsArn = `/centralized/${props.Environment}/app/eventlogs`;
    const importedLogGroup = LogGroup.fromLogGroupArn(
        scope,
        "ImportedLogGroupDashboard",
        `arn:aws:logs:${props.env?.region}:${props.env?.account}:log-group:${centralizeLogsArn}:*`
    );

    const dashboardFunction = new NodejsFunction(scope, `${props.Environment}dashboard`, {
        runtime: Runtime.NODEJS_20_X,
        entry: "src/dashboard/index.ts",
        timeout: Duration.minutes(15),
        memorySize: 256,
        functionName: props.Environment + "-dashboard",
        handler: "handler",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            APP_SECRET_NAME: props.secret.secretName,
            REEL_LIKE_TABLE: props.reelLikeTable.tableName,
            LOG_GROUP_NAME: centralizeLogsArn,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
        },
    });

    props.secret.grantRead(dashboardFunction);
    props.dynamoKey.grantEncryptDecrypt(dashboardFunction);
    dashboardFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    dashboardFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );
    WarmUpDashboard.addTarget(new LambdaFunction(dashboardFunction));
    props.customLogQueue.grantSendMessages(dashboardFunction);
    dashboardFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [
                `arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`,
            ],
            effect: Effect.ALLOW,
        })
    );
    importedLogGroup.grantWrite(dashboardFunction);
    dashboardFunction.addToRolePolicy(new PolicyStatement({
        actions: ["logs:CreateLogStream", "logs:PutLogEvents"],
        resources: [`arn:aws:logs:${props.env?.region}:${props.env?.account}:log-group:${centralizeLogsArn}:*`],
    }));
    dashboardFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props?.Environment}-fisll-assets`,
                `arn:aws:s3:::${props?.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    props.reelLikeTable.grantReadWriteData(dashboardFunction);

    const adminDashboardAPI = props.adminApi.addLambdaDataSource(`${props?.Environment}AdmindashboardDataSource`, dashboardFunction, {
        name: `${props?.Environment}AdmindashboardDataSource`,
    });

    const queries = [
        "getUsersCounts",
        "getDailyActiveUsers",
        "getReelsViews",
        "getReelsLike"
    ];

    queries.forEach((query) => {
        adminDashboardAPI.createResolver(`${query}Resolver`, { typeName: "Query", fieldName: query });
    });

    return dashboardFunction;
};
