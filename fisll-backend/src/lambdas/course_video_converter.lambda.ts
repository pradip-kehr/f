import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { LambdaDestination } from "aws-cdk-lib/aws-s3-notifications";
import { EventType } from "aws-cdk-lib/aws-s3";

export const createCourseVideoConverterLambda = (scope: Construct, props: any) => {
    const courseVideoConverter = new NodejsFunction(scope, "courseVideoConverter", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/moduleSection/course-video-converter.ts",
        functionName: props.Environment + "-course-video-converter",
        handler: "handler",
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        environment: {
            FISLL_VIDEO_BUCKET: props.uploadBucket.bucketName,
            FISLL_STREAMING_BUCKET: props.streamingBucket.bucketName,
            MEDIA_CONVERT_ROLE_ARN: props.mediaConvertRole.roleArn,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName,
        },
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        bundling: {
            externalModules: ['sharp', 'sequelize', 'pg', 'pg-hstore'],
        },
    });

    props.secret.grantRead(courseVideoConverter);

    courseVideoConverter.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));

    courseVideoConverter.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    props.uploadBucket.grantRead(courseVideoConverter);
    props.streamingBucket.grantReadWrite(courseVideoConverter);
    props.customLogQueue.grantSendMessages(courseVideoConverter);

    props.uploadBucket.addEventNotification(
        EventType.OBJECT_CREATED_PUT,
        new LambdaDestination(courseVideoConverter),
        {
            prefix: 'course/',
        }
    );
    props.uploadBucket.addEventNotification(
        EventType.OBJECT_CREATED_PUT,
        new LambdaDestination(courseVideoConverter),
        {
            prefix: 'intro-course/',
        }
    );
    props.uploadBucket.addEventNotification(
        EventType.OBJECT_CREATED_PUT,
        new LambdaDestination(courseVideoConverter),
        {
            prefix: 'challenge-intro/',
        }
    );

    courseVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    courseVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ['rekognition:*'],
            resources: ['*'],
            effect: Effect.ALLOW,
        })
    );

    courseVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ['s3:*Object', 's3:ListBucket', 's3:ListObjectsV2'],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + '/*'],
            effect: Effect.ALLOW,
        })
    );

    courseVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ['s3:*Object', 's3:ListBucket', 's3:ListObjectsV2'],
            resources: [props.streamingBucket.bucketArn, props.streamingBucket.bucketArn + '/*'],
            effect: Effect.ALLOW,
        })
    );

    courseVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["iam:PassRole"],
            resources: [props.mediaConvertRole.roleArn],
            effect: Effect.ALLOW,
        })
    );

    courseVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["mediaconvert:*"],
            resources: ["*"],
            effect: Effect.ALLOW,
        })
    );

    return courseVideoConverter;
}
