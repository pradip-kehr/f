import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";

export const createCoursesLambda = (scope: Construct, props: any) => {
    const WarmUpCoursesLambda = new Rule(scope, 'WarmUpCoursesLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
    });

    const coursesFunction = new NodejsFunction(scope, `${props.Environment}CoursesFunction`, {
        runtime: Runtime.NODEJS_20_X,
        entry: "src/courses/index.ts",
        timeout: Duration.minutes(15),
        memorySize: 256,
        functionName: `${props.Environment}CoursesFunction`,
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

    props.secret.grantRead(coursesFunction);
    coursesFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    coursesFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    props.gamificationLevelQueue.grantSendMessages(coursesFunction);
    props.backgroundQueue.grantSendMessages(coursesFunction);
    props.notification_table.grantReadWriteData(coursesFunction);
    props.gameShareTable.grantReadWriteData(coursesFunction);
    props.customLogQueue.grantSendMessages(coursesFunction);
    props.dynamoKey.grantEncryptDecrypt(coursesFunction);

    WarmUpCoursesLambda.addTarget(new LambdaFunction(coursesFunction));

    coursesFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [
                `arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`,
            ],
            effect: Effect.ALLOW,
        })
    );
    coursesFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );
    coursesFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        }),
    );

    const mobileCoursesDS = props.api.addLambdaDataSource(`${props.Environment}MobileCoursesDS`, coursesFunction, {
        name: `${props.Environment}MobileCoursesDS`,
    });
    const admincoursesDS = props.adminApi.addLambdaDataSource(`${props.Environment}AdminCoursesDS`, coursesFunction, {
        name: `${props.Environment}AdminCoursesDS`,
    });
    const mobileQueries = [
        "getCourses",
        "getCourseById",
    ];
    // not use in mobile or admin
    // "getStarterCourses"
    mobileQueries.forEach(query => {
        mobileCoursesDS.createResolver(query, { typeName: "Query", fieldName: query });
    });
    const adminQueries = [
        "getAllCourses",
        "getCourseById",
        "getRequiredCoursesAdmin",
        "getInCompleteCourseUsers",
        "getUserCoursesAdmin"
    ];
    adminQueries.forEach(query => {
        admincoursesDS.createResolver(query, { typeName: "Query", fieldName: query });
    });
    return coursesFunction;
}
