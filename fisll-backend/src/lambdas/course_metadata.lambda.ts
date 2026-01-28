import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";

export const createCourseMetadataLambda = (scope: Construct, props: any) => {
    const WarmUpCourseMetadataLambda = new Rule(scope, 'WarmUpCourseMetadataLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const courseMetadataFunction = new NodejsFunction(scope, `${props.Environment}-course-metadata`, {
        runtime: Runtime.NODEJS_20_X,
        entry: "src/courses/course-metadata-index.ts",
        timeout: Duration.minutes(15),
        memorySize: 256,
        functionName: `${props.Environment}-course-metadata`,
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

    props.secret.grantRead(courseMetadataFunction);
    courseMetadataFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    courseMetadataFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    props.gamificationLevelQueue.grantSendMessages(courseMetadataFunction);
    props.backgroundQueue.grantSendMessages(courseMetadataFunction);
    props.notification_table.grantReadWriteData(courseMetadataFunction);
    props.gameShareTable.grantReadWriteData(courseMetadataFunction);
    props.customLogQueue.grantSendMessages(courseMetadataFunction);
    props.dynamoKey.grantEncryptDecrypt(courseMetadataFunction);

    WarmUpCourseMetadataLambda.addTarget(new LambdaFunction(courseMetadataFunction));

    courseMetadataFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [
                `arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`,
            ],
            effect: Effect.ALLOW,
        })
    );
    courseMetadataFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );
    courseMetadataFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        }),
    );

    const mobileCourseMetadataDS = props.api.addLambdaDataSource(`${props.Environment}MobileCourseMetadataDS`, courseMetadataFunction, {
        name: `${props.Environment}MobileCourseMetadataDS`,
    });
    const admincourseMetadataDS = props.adminApi.addLambdaDataSource(`${props.Environment}AdminCourseMetadataDS`, courseMetadataFunction, {
        name: `${props.Environment}AdminCourseMetadataDS`,
    });
    const mobileQueries = [
        "getCategoryList",
        "getCourseCompletionMessage"
    ];

    mobileQueries.forEach(query => {
        mobileCourseMetadataDS.createResolver(query, { typeName: "Query", fieldName: query });
    });
    const adminQueries = [
        "getCategoryList",
        "getCourseSubscribers",
        "getAllTitles",
    ];

    adminQueries.forEach(query => {
        admincourseMetadataDS.createResolver(query, { typeName: "Query", fieldName: query });
    });
    return courseMetadataFunction;
}
