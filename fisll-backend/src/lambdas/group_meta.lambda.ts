import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule } from "aws-cdk-lib/aws-events";
import { Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, ManagedPolicy, PolicyStatement } from "aws-cdk-lib/aws-iam";

export const createGroupMetaLambda = (scope: Construct, props: any) => {
    const WarmUpGroupMetaLambda = new Rule(scope, 'WarmUpGroupMetaLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
    });

    // LAMBDA
    const groupMetaLambda = new NodejsFunction(scope, 'group-meta-handler', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/group/group-meta-index.ts",
        functionName: `${props.Environment}-group-meta`,
        handler: "handler",
        tracing: Tracing.ACTIVE,
        layers: [props.sharedLayer],
        vpc: props.vpc,
        securityGroups: [props.existingRedisSG],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
            forceDockerBundling: false,
        },
        environment: {
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            FISLL_STREAMING_BUCKET: props.streamingUrl,
            PROFILE_DOMAIN: props.profileDomain,
            STREAMING_URL: props.streamingUrl,
            DEEP_LINK_PREVIEW_URL: props?.deepLinkPreviewUrl,
            APP_SECRET_NAME: props.secretManager.secretName,
        },
    });


    /**
     * 
     * PERMISSIONS
     **/
    props.secretManager.grantRead(groupMetaLambda);

    WarmUpGroupMetaLambda.addTarget(new LambdaFunction(groupMetaLambda));

    groupMetaLambda.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    groupMetaLambda.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );
    groupMetaLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    )

    groupMetaLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.assetsBucket.bucketArn, props.assetsBucket.bucketArn + '/*'],
            effect: Effect.ALLOW,
        })
    );

    groupMetaLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.streamingBucket.bucketArn, props.streamingBucket.bucketArn + '/*'],
            effect: Effect.ALLOW,
        })
    );

    /**
     * 
     * RESOLVERS
     **/
    const mds = props.api.addLambdaDataSource(
        `${props.Environment}MobileGroupMetaHandler`,
        groupMetaLambda
    );
    const ads = props.adminApi.addLambdaDataSource(
        `${props.Environment}AdminGroupMetaHandler`,
        groupMetaLambda
    );
    const mobileMutations = [
        "deleteConversationsMessages",
        "reportGroupOrUser",
        "leaveGroup",
        "joinGroup",
        "uploadGroupProfileImage",
        "toggleMuteGroup",
        "toggleFavouriteGroup",
    ];

    const adminMutations = [
        "uploadGroupProfileImage",
    ];
    const adminQueries = [
        "getGroupCount",
        "getGroupReports",
    ];

    mobileMutations.forEach(field =>
        mds.createResolver(field, { typeName: "Mutation", fieldName: field })
    );
    adminQueries.forEach(field =>
        ads.createResolver(field, { typeName: "Query", fieldName: field })
    );
    adminMutations.forEach(field =>
        ads.createResolver(field, { typeName: "Mutation", fieldName: field })
    );
}


