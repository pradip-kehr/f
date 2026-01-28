/**
 * THIS file is TESTING PURPOSE ONLY
 * 
 */

// import { Stack, StackProps, Duration } from "aws-cdk-lib";
// import { Construct } from "constructs";
// import * as s3 from "aws-cdk-lib/aws-s3";
// import * as lambda from "aws-cdk-lib/aws-lambda";
// import * as iam from "aws-cdk-lib/aws-iam";
// import * as s3n from "aws-cdk-lib/aws-s3-notifications";
// import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
// import * as cdk from "aws-cdk-lib";

// export class S3VideoPipelineStack extends Stack {
//   constructor(scope: Construct, id: string, props?: StackProps) {
//     super(scope, id, props);

//     const uploadBucket = new s3.Bucket(this, "UploadBucket", {
//       bucketName: "fissl-upload-bucket",
//       removalPolicy: cdk.RemovalPolicy.DESTROY,
//       autoDeleteObjects: true,
//     });

//     const streamingBucket = new s3.Bucket(this, "StreamingBucket", {
//       bucketName: "fissl-streaming-bucket",
//       removalPolicy: cdk.RemovalPolicy.DESTROY,
//       autoDeleteObjects: true,
//     });

//     const mediaConvertRole = new iam.Role(this, "MediaConvertRole", {
//       assumedBy: new iam.ServicePrincipal("mediaconvert.amazonaws.com"),
//     });

//     mediaConvertRole.addToPolicy(
//       new iam.PolicyStatement({
//         actions: ["s3:GetObject", "s3:PutObject"],
//         resources: [
//           uploadBucket.bucketArn + "/*",
//           streamingBucket.bucketArn + "/*",
//         ],
//       })
//     );

//      mediaConvertRole.addToPolicy(
//       new iam.PolicyStatement({
//         actions: ["mediaconvert:*"],
//         resources: ["*"],
//         effect: iam.Effect.ALLOW,
//       })
//     );

//     const triggerFunction = new NodejsFunction(this, "TriggerFunction", {
//       runtime: lambda.Runtime.NODEJS_20_X,
//       entry: "src/s3-video-pipeline/index.ts",
//       handler: "handler",
//       timeout: Duration.minutes(1),
//       environment: {
//         MEDIA_CONVERT_ROLE_ARN: mediaConvertRole.roleArn,
//         OUTPUT_BUCKET: streamingBucket.bucketName,
//       },
//     });

//     triggerFunction.addToRolePolicy(
//       new iam.PolicyStatement({
//         actions: ["iam:PassRole"],
//         resources: [mediaConvertRole.roleArn],
//         effect: iam.Effect.ALLOW,
//       })
//     );

//     triggerFunction.addToRolePolicy(
//       new iam.PolicyStatement({
//         actions: ["s3:GetObject", "s3:PutObject", "s3:ListBucket"],
//         resources: ["*"], // Consider scoping to specific buckets
//         effect: iam.Effect.ALLOW,
//       })
//     );

//     triggerFunction.addToRolePolicy(
//       new iam.PolicyStatement({
//         actions: ["mediaconvert:*"],
//         resources: ["*"],
//         effect: iam.Effect.ALLOW,
//       })
//     );

//     uploadBucket.addEventNotification(
//       s3.EventType.OBJECT_CREATED,
//       new s3n.LambdaDestination(triggerFunction),
//       { suffix: ".mp4" }
//     );
//   }
// }
