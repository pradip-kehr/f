import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Rule } from "aws-cdk-lib/aws-events";
import { Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, ManagedPolicy, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Table } from "aws-cdk-lib/aws-dynamodb";

export const createFriendMetaLambda = (scope: Construct, props: any) => {
    const WarmUpFriendMetaLambda = new Rule(scope, 'WarmUpFriendMetaLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
    });
    // LAMBDA
    const friendMetaLambda = new NodejsFunction(scope, 'friend-meta-handler', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/friendRequest/friend-meta-index.ts",
        functionName: `${props.Environment}-friend-meta`,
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
            FISLL_ASSETS_BUCKET: props?.assetsBucket.bucketName,
            PROFILE_DOMAIN: props?.profileDomain,
            NOTIFICATIONS_TABLE: props?.notificationsTable.tableName,
            CUSTOM_LOG_QUEUE_URL: props?.customLogQueue.queueUrl,
            APP_SECRET_NAME: props?.secretManager.secretName,
            USER_LOG_ACTIVITY_TABLE: props?.userLogActivityTable.tableName,
        },
    });


    /**
     * 
     * PERMISSIONS
     **/
    props.secretManager.grantRead(friendMetaLambda);

    WarmUpFriendMetaLambda.addTarget(new LambdaFunction(friendMetaLambda));

    friendMetaLambda.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    friendMetaLambda.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );
    friendMetaLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    )

    friendMetaLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.assetsBucket.bucketArn, props.assetsBucket.bucketArn + '/*'],
            effect: Effect.ALLOW,
        })
    );

    props.userLogActivityTable.grantReadWriteData(friendMetaLambda);

    props.customLogQueue.grantSendMessages(friendMetaLambda);
    props.notificationsTable.grantReadWriteData(friendMetaLambda);
    props.dynamoKey.grantEncryptDecrypt(friendMetaLambda);

    /**
     * 
     * RESOLVERS
     **/
    const mds = props.api.addLambdaDataSource(
        `${props.Environment}MobileFriendMetaHandler`,
        friendMetaLambda
    );

    const mutations = [
        "unFriend",
        "blockFriend",
        "unblockFriend"
    ];

    const queries = [
        "getUserProfile",
        "getBlockedUsers"
    ];

    mutations.forEach(field =>
        mds.createResolver(field, { typeName: "Mutation", fieldName: field })
    );

    queries.forEach(field =>
        mds.createResolver(field, { typeName: "Query", fieldName: field })
    );
}


