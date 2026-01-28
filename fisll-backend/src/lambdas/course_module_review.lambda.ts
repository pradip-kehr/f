import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createCourseModuleReviewLambda = (scope: Construct, props: any) => {
    const WarmUpCourseModuleReview = new Rule(scope, 'WarmUpCourseModuleReview', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const courseModuleReviewHandler = new NodejsFunction(scope, 'courseModuleReview', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/courseModule/course-module-review-index.ts",
        functionName: `${props.Environment}-module-review`,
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

    props.secret.grantRead(courseModuleReviewHandler);
    courseModuleReviewHandler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    courseModuleReviewHandler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    WarmUpCourseModuleReview.addTarget(new LambdaFunction(courseModuleReviewHandler));
    props.customLogQueue.grantSendMessages(courseModuleReviewHandler);

    courseModuleReviewHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );
    courseModuleReviewHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    const adminCourseModuleReviewAPI = props.adminApi.addLambdaDataSource(`${props?.Environment}AdmincourseModuleReviewHandler`, courseModuleReviewHandler);

    const mutations = [
        "storeCourseModuleReview",
        "deleteCourseModuleReviewByAdmin"
    ];
    // not use in mobile or admin
    // "updateCourseModuleReview",
    // "deleteCourseModuleReview",


    mutations.forEach(mutation => {
        adminCourseModuleReviewAPI.createResolver(mutation, { typeName: "Mutation", fieldName: mutation });
    });

    return courseModuleReviewHandler;
}
