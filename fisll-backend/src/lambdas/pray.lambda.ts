import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createPrayLambda = (scope: Construct, props: any) => {
    const WarmUpPrayLambda = new Rule(scope, 'WarmUpPrayLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
    });

    const prayHandler = new NodejsFunction(scope, 'pray', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        entry: "src/pray/index.ts",
        functionName: props.Environment + "-pray",
        handler: "handler",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            APP_SECRET_NAME: props.secret.secretName,
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            PROFILE_DOMAIN: props.profileDomain,
        },
    });

    props.secret.grantRead(prayHandler);
    WarmUpPrayLambda.addTarget(new LambdaFunction(prayHandler));

    prayHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    prayHandler.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:headObject", "s3:GetObject", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    prayHandler.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));

    prayHandler.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    const mobilePrayAPI = props.api.addLambdaDataSource(`${props.Environment}MobileprayHandler`, prayHandler);
    const adminPrayAPI = props.adminApi.addLambdaDataSource(`${props.Environment}AdminprayHandler`, prayHandler);

    const mobileMutations = [
        "createPray"
    ]

    mobileMutations.forEach((mutation) => {
        mobilePrayAPI.createResolver(mutation, { typeName: "Mutation", fieldName: mutation, });
    });
    const adminQueries = [
        "getPray",
        "getPrayerUsersByDateRange"
    ]
    adminQueries.forEach((query) => {
        adminPrayAPI.createResolver(query, { typeName: "Query", fieldName: query, });
    });

    return prayHandler;
};
