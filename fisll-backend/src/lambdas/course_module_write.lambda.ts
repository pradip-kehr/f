import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createCourseModuleWriteLambda = (scope: Construct, props: any) => {
    const WarmUpCourseModuleWrite = new Rule(scope, 'WarmUpCourseModuleWrite', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const courseModuleWriteHandler = new NodejsFunction(scope, 'courseModuleWrite', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/courseModule/course-module-write-index.ts",
        functionName: `${props.Environment}-module-write`,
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

    props.secret.grantRead(courseModuleWriteHandler);
    courseModuleWriteHandler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    courseModuleWriteHandler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    WarmUpCourseModuleWrite.addTarget(new LambdaFunction(courseModuleWriteHandler));
    props.customLogQueue.grantSendMessages(courseModuleWriteHandler);

    courseModuleWriteHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );
    courseModuleWriteHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    const adminCourseModuleWriteAPI = props.adminApi.addLambdaDataSource(`${props?.Environment}AdmincourseModuleWriteHandler`, courseModuleWriteHandler);

    const mutations = [
        "createCourseModule",
        "updateCourseModule",
        "deleteCourseModule",
    ];

    mutations.forEach(mutation => {
        adminCourseModuleWriteAPI.createResolver(mutation, { typeName: "Mutation", fieldName: mutation });
    });

    return courseModuleWriteHandler;
}
