import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createQuestionnaireLambda = (scope: Construct, props: any) => {
    const WarmUpQuestionnaire = new Rule(scope, 'WarmUpQuestionnaire', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const QuestionnaireFunction = new NodejsFunction(scope, `${props.Environment}questionnaire`, {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(10),
        memorySize: 512,
        entry: "src/questionnaire/index.ts",
        functionName: props.Environment + "-questionnaire",
        handler: "handler",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            ENVIROMENT: props.Environment,
            USER_POOL: props.userPool,
            PROFILE_DOMAIN: props.profileDomain,
            FISLL_VIDEO_BUCKET: props.uploadBucket.bucketName,
            FISLL_STREAMING_BUCKET: props.streamingBucket.bucketName,
            FISLL_ASSETS_BUCKET: props?.Environment + "-fisll-assets",
            VIDEO_STREAMING_DISTRIBUTION_DOMAIN: props.streamingURL,
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    props.secret.grantRead(QuestionnaireFunction);
    QuestionnaireFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    QuestionnaireFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    QuestionnaireFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    QuestionnaireFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        }),
    );

    QuestionnaireFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.streamingBucket.bucketArn, props.streamingBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        })
    );

    QuestionnaireFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    WarmUpQuestionnaire.addTarget(new LambdaFunction(QuestionnaireFunction));

    const mobileQuestionnaireDS = props.api.addLambdaDataSource(`${props.Environment}MobileQuestionnaireDataSource`, QuestionnaireFunction);
    const adminQuestionnaireDS = props.adminApi.addLambdaDataSource(`${props.Environment}AdminQuestionnaireDataSource`, QuestionnaireFunction);

    const mobileQueries = [
        "getQuestionnaire",
    ]
    // not use in mobile or admin
    // "uploadQuestionDocumentSignURL",
    const mobileMutations = [
        "saveQuestionnaireAnswer",
    ]

    mobileQueries.forEach((query) => {
        mobileQuestionnaireDS.createResolver(`${query}Resolver`, { typeName: "Query", fieldName: query });
    })

    mobileMutations.forEach((mutation) => {
        mobileQuestionnaireDS.createResolver(`${mutation}Resolver`, { typeName: "Mutation", fieldName: mutation });
    })
    const adminQueries = [
        "getQuestionnaire",
    ]
    adminQueries.forEach((query) => {
        adminQuestionnaireDS.createResolver(`${query}Resolver`, { typeName: "Query", fieldName: query });
    })
    return QuestionnaireFunction;
}
