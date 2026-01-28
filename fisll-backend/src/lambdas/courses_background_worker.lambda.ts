import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";
import { Duration } from "aws-cdk-lib";

export const createCoursesBackgroundWorkerLambda = (scope: Construct, props: any) => {
    const backgroundWorkerFn = new NodejsFunction(scope, 'courses-background-worker', {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        handler: 'handler',
        memorySize: 256,
        functionName: `${props.Environment}-courses-background-worker`,
        entry: 'src/courses/coursesBackgroundWorker.ts',
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            APP_SECRET_NAME: props.secret.secretName,
            CUSTOM_LOG_QUEUE_URL: props.customLogQueue.queueUrl,
        }
    });

    props.secret.grantRead(backgroundWorkerFn);
    backgroundWorkerFn.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    backgroundWorkerFn.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    backgroundWorkerFn.addEventSource(new SqsEventSource(props.backgroundQueue));

    backgroundWorkerFn.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    props.customLogQueue.grantSendMessages(backgroundWorkerFn);
    props.dynamoKey.grantEncryptDecrypt(backgroundWorkerFn);

    backgroundWorkerFn.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [
                `arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`,
            ],
            effect: Effect.ALLOW,
        })
    );

    return backgroundWorkerFn;
}
