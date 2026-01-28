import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";

export const createStarterProgramsLambda = (scope: Construct, props: any) => {
    const WarmUpStarterProgramsServiceLambda = new Rule(scope, 'WarmUpStarterProgramsServiceLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const starterProgramsServiceLambda = new NodejsFunction(scope, 'StarterProgramsService', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 256,
        entry: "src/starterprograms/index.ts",
        functionName: props.Environment + "-starter-programs",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            FISLL_VIDEO_BUCKET: props.uploadBucket.bucketName,
            FISLL_STREAMING_BUCKET: props.streamingBucket.bucketName,
            VIDEO_STREAMING_DISTRIBUTION_DOMAIN: props.streamingURL,
            NOTIFICATIONS_TABLE_NAME: props.notification_table.tableName,
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
            GAMIFICATION_LEVEL_QUEUE_URL: props.gamificationLevelQueue.queueUrl,
            APP_SECRET_NAME: props.secret.secretName
        },
    });

    props.secret.grantRead(starterProgramsServiceLambda);
    starterProgramsServiceLambda.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    starterProgramsServiceLambda.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    props.gamificationLevelQueue.grantSendMessages(starterProgramsServiceLambda);
    props.dynamoKey.grantEncryptDecrypt(starterProgramsServiceLambda);
    props.customLogQueue.grantSendMessages(starterProgramsServiceLambda);
    props.notification_table.grantReadWriteData(starterProgramsServiceLambda);

    starterProgramsServiceLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    starterProgramsServiceLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        }),
    );

    starterProgramsServiceLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.streamingBucket.bucketArn, props.streamingBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        })
    );

    starterProgramsServiceLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    WarmUpStarterProgramsServiceLambda.addTarget(new LambdaFunction(starterProgramsServiceLambda));

    const mds = props.api.addLambdaDataSource(`${props.Environment}MobileStarterProgramsServiceDataSource`, starterProgramsServiceLambda);

    const queries = [
        "checkStarterProgram",
        "generateCourseTaskDocumentSignedUrl",
        "getSectionTasks",
        "generateReferralEvidenceDocumentSigned",
        "getReferralEvidences"
    ];

    queries.forEach(query => {
        mds.createResolver(query, { typeName: "Query", fieldName: query });
    });

    return starterProgramsServiceLambda;
}
