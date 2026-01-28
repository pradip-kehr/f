import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";

export const createChallengeWriteLambda = (scope: Construct, props: any) => {
    const WarmUpChallengeWriteLambda = new Rule(scope, 'WarmUpChallengeWriteService', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const challengeWriteLambda = new NodejsFunction(scope, 'ChallengeWriteService', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        entry: "src/challengeService/challenge-write-index.ts",
        functionName: props.Environment + "-challenge-write-service",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.lambdaSG],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            FISLL_VIDEO_BUCKET: props.uploadBucket.bucketName,
            VIDEO_STREAMING_DISTRIBUTION_DOMAIN: props.streamingURL,
            PROFILE_DOMAIN: props.profileDomain,
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    props.secret.grantRead(challengeWriteLambda);

    challengeWriteLambda.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    challengeWriteLambda.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    WarmUpChallengeWriteLambda.addTarget(new LambdaFunction(challengeWriteLambda));

    challengeWriteLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        }),
    );
    challengeWriteLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    )
    challengeWriteLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    const ads = props.adminApi.addLambdaDataSource(
        `${props.Environment}AdminChallengeWriteServiceDataSource`,
        challengeWriteLambda
    );

    const adminMutations = [
        "createChallenge",
        "updateChallenge",
        "changeChallengeReelStatus",
        "uploadChallengeIntroVideo",
        "deleteChallenge",
    ];

    adminMutations.forEach(field =>
        ads.createResolver(field, { typeName: "Mutation", fieldName: field })
    );

    return challengeWriteLambda;
}
