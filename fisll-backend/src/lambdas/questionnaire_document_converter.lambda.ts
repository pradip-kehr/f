import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { LambdaDestination } from "aws-cdk-lib/aws-s3-notifications";
import { EventType } from "aws-cdk-lib/aws-s3";

export const createQuestionnaireDocumentConverterLambda = (scope: Construct, props: any) => {
    const uploadQuestionDocumentConverter = new NodejsFunction(scope, `${props.Environment}uploadQuestionDocumentConverter`, {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/questionnaire/uploadQuestionDocumentConverter.ts",
        functionName: props.Environment + "-uploadQuestionDocumentConverter",
        handler: "handler",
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
            APP_SECRET_NAME: props.secret.secretName,
        },
    });

    props.secret.grantRead(uploadQuestionDocumentConverter);
    uploadQuestionDocumentConverter.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    uploadQuestionDocumentConverter.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    props.uploadBucket.grantRead(uploadQuestionDocumentConverter);
    props.streamingBucket.grantReadWrite(uploadQuestionDocumentConverter);

    props.uploadBucket.addEventNotification(
        EventType.OBJECT_CREATED_PUT,
        new LambdaDestination(uploadQuestionDocumentConverter),
        {
            prefix: 'course-question-answers/',
        }
    );

    uploadQuestionDocumentConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    uploadQuestionDocumentConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ['rekognition:*'],
            resources: ['*'],
            effect: Effect.ALLOW,
        })
    );

    uploadQuestionDocumentConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ['s3:*Object', 's3:ListBucket', 's3:ListObjectsV2'],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + '/*'],
            effect: Effect.ALLOW,
        })
    );

    uploadQuestionDocumentConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ['s3:*Object', 's3:ListBucket', 's3:ListObjectsV2'],
            resources: [props.streamingBucket.bucketArn, props.streamingBucket.bucketArn + '/*'],
            effect: Effect.ALLOW,
        })
    );

    return uploadQuestionDocumentConverter;
}
