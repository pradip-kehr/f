import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createDailyCourseTaskNotificationLambda = (scope: Construct, props: any) => {
    const dailyCourseTaskNotificationLambdaFunction = new NodejsFunction(scope, 'dailyCourseTaskNotificationLambdaFunction', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/starterprograms/course-task-notification-alert.ts",
        functionName: props.Environment + "-course-task-notification-alert",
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

    props.secret.grantRead(dailyCourseTaskNotificationLambdaFunction);
    dailyCourseTaskNotificationLambdaFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    dailyCourseTaskNotificationLambdaFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );
    props.dynamoKey.grantEncryptDecrypt(dailyCourseTaskNotificationLambdaFunction);

    // EventBridge Rule (6 AM IST → 00:30 UTC)
    const dailyCourseTaskNotificationRule = new Rule(scope, 'DailyCourseTaskNotificationRule', {
        schedule: Schedule.cron({
            minute: "0",  // 00:30 UTC
            hour: "6",     // => 6:00 AM IST
            day: "*",
            month: "*",
            year: "*",
        }),
    });
    dailyCourseTaskNotificationRule.addTarget(new LambdaFunction(dailyCourseTaskNotificationLambdaFunction));
    props.notification_table.grantReadWriteData(dailyCourseTaskNotificationLambdaFunction);

    dailyCourseTaskNotificationLambdaFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    return dailyCourseTaskNotificationLambdaFunction;
}
