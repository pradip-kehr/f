import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";

export const createCoursesWriteLambda = (scope: Construct, props: any) => {
    const WarmUpCoursesWriteLambda = new Rule(scope, 'WarmUpCoursesWriteLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const coursesWriteFunction = new NodejsFunction(scope, `${props.Environment}-course-write`, {
        runtime: Runtime.NODEJS_20_X,
        entry: "src/courses/course-write-index.ts",
        timeout: Duration.minutes(15),
        memorySize: 256,
        functionName: `${props.Environment}-course-write`,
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

    props.secret.grantRead(coursesWriteFunction);
    coursesWriteFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    coursesWriteFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    props.gamificationLevelQueue.grantSendMessages(coursesWriteFunction);
    props.backgroundQueue.grantSendMessages(coursesWriteFunction);
    props.notification_table.grantReadWriteData(coursesWriteFunction);
    props.gameShareTable.grantReadWriteData(coursesWriteFunction);
    props.customLogQueue.grantSendMessages(coursesWriteFunction);
    props.dynamoKey.grantEncryptDecrypt(coursesWriteFunction);

    WarmUpCoursesWriteLambda.addTarget(new LambdaFunction(coursesWriteFunction));

    coursesWriteFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [
                `arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`,
            ],
            effect: Effect.ALLOW,
        })
    );
    coursesWriteFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );
    coursesWriteFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        }),
    );

    const adminCoursesWriteDS = props.adminApi.addLambdaDataSource(`${props.Environment}AdminCoursesWriteDS`, coursesWriteFunction, {
        name: `${props.Environment}AdminCoursesWriteDS`,
    });
    const mobileCoursesWriteDS = props.api.addLambdaDataSource(`${props.Environment}MobileCoursesWriteDS`, coursesWriteFunction, {
        name: `${props.Environment}MobileCoursesWriteDS`,
    });
    const adminMutations = [
        "createCourse",
        "deleteCourse",
    ];

    adminMutations.forEach(mutation => {
        adminCoursesWriteDS.createResolver(mutation, { typeName: "Mutation", fieldName: mutation });
    });
    const mobileMutations = [
        "subscribeCourse",
    ];
    // not use in mobile or admin
    // "unsubscribeCourse",

    mobileMutations.forEach(mutation => {
        mobileCoursesWriteDS.createResolver(mutation, { typeName: "Mutation", fieldName: mutation });
    });
    return coursesWriteFunction;
}
