import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";

export const createCourseAdminWriteLambda = (scope: Construct, props: any) => {
    const WarmUpCourseAdminWriteLambda = new Rule(scope, 'WarmUpCourseAdminWriteLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const courseAdminWriteFunction = new NodejsFunction(scope, `${props.Environment}-course-admin-write`, {
        runtime: Runtime.NODEJS_20_X,
        entry: "src/courses/course-admin-write-index.ts",
        timeout: Duration.minutes(15),
        memorySize: 256,
        functionName: `${props.Environment}-course-admin-write`,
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
            COURSE_BACKGROUND_QUEUE_URL: props.backgroundQueue.queueUrl,
            FISLL_VIDEO_BUCKET: props.uploadBucket.bucketName,
            NOTIFICATIONS_TABLE_NAME: props.notification_table.tableName,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            GAMIFICATION_LEVEL_QUEUE_URL: props.gamificationLevelQueue.queueUrl,
            DEEP_LINK_PREVIEW_URL: props?.deepLinkPreviewUrl,
            GAME_SHARE_TABLE: props.gameShareTable.tableName,
            APP_SECRET_NAME: props.secret.secretName,
            PROFILE_DOMAIN: props.profileDomain,
            VIDEO_STREAMING_DISTRIBUTION_DOMAIN: props.streamingURL
        },
    });

    props.secret.grantRead(courseAdminWriteFunction);
    courseAdminWriteFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    courseAdminWriteFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    props.gamificationLevelQueue.grantSendMessages(courseAdminWriteFunction);
    props.backgroundQueue.grantSendMessages(courseAdminWriteFunction);
    props.notification_table.grantReadWriteData(courseAdminWriteFunction);
    props.gameShareTable.grantReadWriteData(courseAdminWriteFunction);
    props.customLogQueue.grantSendMessages(courseAdminWriteFunction);
    props.dynamoKey.grantEncryptDecrypt(courseAdminWriteFunction);

    WarmUpCourseAdminWriteLambda.addTarget(new LambdaFunction(courseAdminWriteFunction));

    courseAdminWriteFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [
                `arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`,
            ],
            effect: Effect.ALLOW,
        })
    );
    courseAdminWriteFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );
    courseAdminWriteFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        }),
    );

    const mobileCourseAdminWriteDS = props.api.addLambdaDataSource(`${props.Environment}MobileCourseWriteDS`, courseAdminWriteFunction, {
        name: `${props.Environment}MobileCourseWriteDS`,
    });
    const adminCourseAdminWriteDS = props.adminApi.addLambdaDataSource(`${props.Environment}AdminCourseWriteDS`, courseAdminWriteFunction, {
        name: `${props.Environment}AdminCourseWriteDS`,
    });
    const mobileMutations = [
        "saveGameShareCount"
    ];

    mobileMutations.forEach(mutation => {
        mobileCourseAdminWriteDS.createResolver(mutation, { typeName: "Mutation", fieldName: mutation });
    });
    const adminMutations = [
        "uploadCourseImages",
        "uploadCourseIntroVideo",
        "updateRequiredCoursesAdmin",
        "sendNotificationForCourseMeeting",
    ];

    adminMutations.forEach(mutation => {
        adminCourseAdminWriteDS.createResolver(mutation, { typeName: "Mutation", fieldName: mutation });
    });

    return courseAdminWriteFunction;
}
