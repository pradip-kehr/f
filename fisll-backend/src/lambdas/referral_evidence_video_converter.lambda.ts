import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { LambdaDestination } from "aws-cdk-lib/aws-s3-notifications";
import { EventType } from "aws-cdk-lib/aws-s3";

export const createReferralEvidenceVideoConverterLambda = (scope: Construct, props: any) => {
    const referralEvidenceVideoConverter = new NodejsFunction(scope, "referralEvidenceVideoConverter", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        memorySize: 512,
        entry: "src/starterprograms/referral-evidence-video-converter.ts",
        functionName: props.Environment + "-referral-evidence-video-converter",
        handler: "handler",
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        environment: {
            FISLL_VIDEO_BUCKET: props.uploadBucket.bucketName,
            FISLL_STREAMING_BUCKET: props.streamingBucket.bucketName,
            MEDIA_CONVERT_ROLE_ARN: props.mediaConvertRole.roleArn,
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
            APP_SECRET_NAME: props.secret.secretName,
        },
        layers: [props.sharedLayer],
        bundling: {
            externalModules: ['sharp', 'sequelize', 'pg', 'pg-hstore'],
        },
    });

    props.secret.grantRead(referralEvidenceVideoConverter);
    referralEvidenceVideoConverter.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    referralEvidenceVideoConverter.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    props.streamingBucket.grantReadWrite(referralEvidenceVideoConverter);

    referralEvidenceVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    referralEvidenceVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["iam:PassRole"],
            resources: [props.mediaConvertRole.roleArn],
            effect: Effect.ALLOW,
        })
    );

    referralEvidenceVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["mediaconvert:*"],
            resources: ["*"],
            effect: Effect.ALLOW,
        })
    );

    referralEvidenceVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    referralEvidenceVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [props.uploadBucket.bucketArn, props.uploadBucket.bucketArn + "/*"],
            effect: Effect.ALLOW,
        })
    );

    referralEvidenceVideoConverter.addToRolePolicy(
        new PolicyStatement({
            actions: ['rekognition:*'],
            resources: ['*'],
            effect: Effect.ALLOW,
        })
    );

    props.uploadBucket.addEventNotification(
        EventType.OBJECT_CREATED_PUT,
        new LambdaDestination(referralEvidenceVideoConverter),
        {
            prefix: 'referral_evidence/',
        }
    );

    return referralEvidenceVideoConverter;
}
