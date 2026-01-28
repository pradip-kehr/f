import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createCourseProgressLambda = (scope: Construct, props: any) => {
    const WarmUpCourseProgressLambda = new Rule(scope, 'WarmUpCourseProgressLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const courseProgressLambda = new NodejsFunction(scope, 'CourseProgress', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 256,
        entry: "src/courseProgress/index.ts",
        functionName: props.Environment + "-progress",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            NOTIFICATIONS_TABLE_NAME: props.notification_table.tableName,
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            GAMIFICATION_LEVEL_QUEUE_URL: props.gamificationLevelQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    props.secret.grantRead(courseProgressLambda);
    courseProgressLambda.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    courseProgressLambda.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    props.customLogQueue.grantSendMessages(courseProgressLambda);
    props.gamificationLevelQueue.grantSendMessages(courseProgressLambda);
    props.notification_table.grantReadWriteData(courseProgressLambda);
    props.dynamoKey.grantEncryptDecrypt(courseProgressLambda);

    courseProgressLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    courseProgressLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    WarmUpCourseProgressLambda.addTarget(new LambdaFunction(courseProgressLambda));
    const adminCourseProgressDS = props.adminApi.addLambdaDataSource(`${props.Environment}AdminCourseProgressDataSource`, courseProgressLambda);
    const mobileCourseProgressDS = props.api.addLambdaDataSource(`${props.Environment}MobileCourseProgressDataSource`, courseProgressLambda);

    mobileCourseProgressDS.createResolver("updateSectionProgress", {
        typeName: "Mutation",
        fieldName: "updateSectionProgress",
    });
    adminCourseProgressDS.createResolver("updateSectionProgress", {
        typeName: "Mutation",
        fieldName: "updateSectionProgress",
    });

    return courseProgressLambda;
}
