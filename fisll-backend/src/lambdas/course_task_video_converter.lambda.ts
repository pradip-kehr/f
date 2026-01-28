import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { LambdaDestination } from "aws-cdk-lib/aws-s3-notifications";
import { EventType } from "aws-cdk-lib/aws-s3";

export const createCourseTaskVideoConverterLambda = (scope: Construct, props: any) => {
    const courseTaskVideoConverter = new NodejsFunction(scope, "courseTaskVideoConverter", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/starterprograms/course-task-video-converter.ts",
        functionName: props.Environment + "-course-task-video-converter",
        handler: "handler",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sharp', 'sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            FISLL_VIDEO_BUCKET: props.uploadBucket.bucketName,
            FISLL_STREAMING_BUCKET: props.streamingBucket.bucketName,
            MEDIA_CONVERT_ROLE_ARN: props.mediaConvertRole.roleArn,
            NOTIFICATIONS_TABLE_NAME: props.notification_table.tableName,
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            GAMIFICATION_LEVEL_QUEUE_URL: props.gamificationLevelQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName
        },
    });

    props.secret.grantRead(courseTaskVideoConverter);
    courseTaskVideoConverter.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    courseTaskVideoConverter.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );
    props.dynamoKey.grantEncryptDecrypt(courseTaskVideoConverter);

    props.gamificationLevelQueue.grantSendMessages(courseTaskVideoConverter);
    props.uploadBucket.grantRead(courseTaskVideoConverter);
    props.streamingBucket.grantReadWrite(courseTaskVideoConverter);
    props.customLogQueue.grantSendMessages(courseTaskVideoConverter);
    props.notification_table.grantReadWriteData(courseTaskVideoConverter);

    props.uploadBucket.addEventNotification(
        EventType.OBJECT_CREATED_PUT,
        new LambdaDestination(courseTaskVideoConverter),
        {
            prefix: 'course_task/',
        }
    );

    courseTaskVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["iam:PassRole"],
            resources: [props.mediaConvertRole.roleArn],
            effect: Effect.ALLOW,
        })
    );

    courseTaskVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["mediaconvert:*"],
            resources: ["*"],
            effect: Effect.ALLOW,
        })
    );

    courseTaskVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    courseTaskVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        })
    );

    courseTaskVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    courseTaskVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ['rekognition:*'],
            resources: ['*'],
            effect: Effect.ALLOW,
        })
    );

    return courseTaskVideoConverter;
}
