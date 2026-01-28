import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";

export const createHashtagLambda = (scope: Construct, props: any) => {
    const warmUpHashtag = new Rule(scope, 'WarmUpHashtag', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const hashtagHandler = new NodejsFunction(scope, 'hashtag', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/hashtag/index.ts",
        functionName: `${props?.Environment}-hashtag`,
        handler: "handler",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.lambdaSG],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    props.secret.grantRead(hashtagHandler);

    hashtagHandler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    hashtagHandler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    warmUpHashtag.addTarget(new LambdaFunction(hashtagHandler));

    hashtagHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    hashtagHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
            effect: Effect.ALLOW,
        })
    );

    const mobileHashtagAPI = props.api.addLambdaDataSource(`${props?.Environment}mobilehashtagHandler`, hashtagHandler);
    const adminHashtagAPI = props.adminApi.addLambdaDataSource(`${props?.Environment}AdminhashtagHandler`, hashtagHandler);
    mobileHashtagAPI.createResolver("getSearchHashtags", {
        typeName: "Query",
        fieldName: "getSearchHashtags",
    });
    adminHashtagAPI.createResolver("getSearchHashtags", {
        typeName: "Query",
        fieldName: "getSearchHashtags",
    });
    return hashtagHandler;
}
