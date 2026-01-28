import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createCourseModuleLambda = (scope: Construct, props: any) => {
    // Course Module Handlers and Resolvers
    const WarmUpCourseModule = new Rule(scope, 'WarmUpCourseModule', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const courseModuleHandler = new NodejsFunction(scope, 'courseModule', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/courseModule/index.ts",
        functionName: `${props.Environment}-module`,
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
            FISLL_VIDEO_BUCKET: `${props.Environment}-fisll-video-upload`,
            VIDEO_STREAMING_DISTRIBUTION_DOMAIN: props.streamingURL,
            PROFILE_DOMAIN: props.profileDomain,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    props.secret.grantRead(courseModuleHandler);
    courseModuleHandler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    courseModuleHandler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    WarmUpCourseModule.addTarget(new LambdaFunction(courseModuleHandler));
    props.customLogQueue.grantSendMessages(courseModuleHandler);

    courseModuleHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );
    courseModuleHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    const mobileCourseModuleAPI = props.api.addLambdaDataSource(`${props?.Environment}MobilecourseModuleHandler`, courseModuleHandler);
    const adminCourseModuleAPI = props.adminApi.addLambdaDataSource(`${props?.Environment}AdmincourseModuleHandler`, courseModuleHandler);
    const mobileQueries = [
        "getCourseModulesWithSections",
    ];

    mobileQueries.forEach(query => {
        mobileCourseModuleAPI.createResolver(query, { typeName: "Query", fieldName: query });
    });
    const adminQueries = [
        "getCourseModules",
        "getCourseModuleById",
        "getCourseModuleReview"
    ];

    adminQueries.forEach(query => {
        adminCourseModuleAPI.createResolver(query, { typeName: "Query", fieldName: query });
    });
    return courseModuleHandler;
}
