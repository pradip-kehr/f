import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createDailyCourseTaskNotificationExpireLambda = (scope: Construct, props: any) => {
    const dailyCourseTaskNotificationExpireLambdaFunction = new NodejsFunction(scope, 'dailyCourseTaskNotificationExpireLambdaFunction', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/starterprograms/course-task-notification-expire-alert.ts",
        functionName: props.Environment + "-course-task-notification-expire-alert",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            NOTIFICATIONS_TABLE_NAME: props.notification_table.tableName,
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    props.secret.grantRead(dailyCourseTaskNotificationExpireLambdaFunction);
    dailyCourseTaskNotificationExpireLambdaFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    dailyCourseTaskNotificationExpireLambdaFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );
    props.dynamoKey.grantEncryptDecrypt(dailyCourseTaskNotificationExpireLambdaFunction);

    // EventBridge Rule (6 AM IST → 00:30 UTC)
    const dailyCourseTaskNotificationExpireRule = new Rule(scope, 'DailyCourseTaskNotificationExpireRule', {
        schedule: Schedule.cron({
            minute: "5",   // 05 minutes past
            hour: "0",     // 12 AM UTC
            day: "*",
            month: "*",
            year: "*",
        }),
    });
    dailyCourseTaskNotificationExpireRule.addTarget(new LambdaFunction(dailyCourseTaskNotificationExpireLambdaFunction));
    props.notification_table.grantReadWriteData(dailyCourseTaskNotificationExpireLambdaFunction);

    dailyCourseTaskNotificationExpireLambdaFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    return dailyCourseTaskNotificationExpireLambdaFunction;
}
