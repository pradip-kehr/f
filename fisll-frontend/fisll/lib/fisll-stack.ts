import * as cdk from "aws-cdk-lib";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import { Construct } from "constructs";
// import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as iam from "aws-cdk-lib/aws-iam";
import * as cf from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";

export class FisllStack extends cdk.Stack {
    constructor(scope: Construct, id: string, props?: cdk.StackProps) {
        super(scope, id, props);

        const websiteBucket = new s3.Bucket(this, "FisllWebBucket", {
            websiteIndexDocument: "index.html",
            websiteErrorDocument: "index.html",
        });
        const bucketArn = websiteBucket.bucketArn;
        const policy = new iam.PolicyStatement({
            actions: ["s3:GetObject", "s3:ListBucket"],
            resources: [`${bucketArn}/*`, `${bucketArn}`],
            principals: [new iam.ServicePrincipal("cloudfront.amazonaws.com")],
        });
        const dist = cf.Distribution.fromDistributionAttributes(this, "dist", {
            distributionId: "E1ASELNK6O43NM",
            domainName: "d234bxxbn0ega6.cloudfront.net",
        });
        new s3deploy.BucketDeployment(this, "DeployFisllWebBucket", {
            sources: [s3deploy.Source.asset("../dist")],
            destinationBucket: websiteBucket,
            distribution: dist,
        });
        websiteBucket.addToResourcePolicy(policy);
    }
}

export class FisllStackQA extends cdk.Stack {
    constructor(scope: Construct, id: string, props?: cdk.StackProps) {
        super(scope, id, props);

        const websiteBucket = new s3.Bucket(this, "FisllWebBucketQA", {
            websiteIndexDocument: "index.html",
            websiteErrorDocument: "index.html",
        });       
        const bucketArn = websiteBucket.bucketArn;
        const policy = new iam.PolicyStatement({
            actions: ["s3:GetObject", "s3:ListBucket"],
            resources: [`${bucketArn}/*`, `${bucketArn}`],
            principals: [new iam.ServicePrincipal("cloudfront.amazonaws.com")],
        });
        const dist = cf.Distribution.fromDistributionAttributes(this, "dist", {
            distributionId: "EJXEYR118B5EP",
            domainName: "d7tsfbzrpn1ut.cloudfront.net",
        });
        new s3deploy.BucketDeployment(this, "DeployFisllWebBucketQA", {
            sources: [s3deploy.Source.asset("../dist")],
            destinationBucket: websiteBucket,
            distribution: dist,
        });
        websiteBucket.addToResourcePolicy(policy);
    }
}

export class FisllStackNewDev extends cdk.Stack {
    constructor(scope: Construct, id: string, props?: cdk.StackProps) {
        super(scope, id, props);
        const websiteBucket = new s3.Bucket(this, "FisllWebBucketNewDev", {
            blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
            // removalPolicy: cdk.RemovalPolicy.DESTROY, // 
            // autoDeleteObjects: true, // 
        });
        const aasaContentTypeFix = new cf.Function(this,"FisllNewDevContentTypeFix",{
            code: cf.FunctionCode.fromInline(`
                function handler(event) {
                    var response = event.response;
                    var request = event.request;
                
                    if (request.uri === "/.well-known/apple-app-site-association") {
                    response.headers["content-type"] = {
                        value: "application/json"
                    };
                    }                
                    return response;
                }`),
            }
        );

        const distribution = new cf.Distribution(this, "FisllWebDistribution", {
            defaultRootObject: "index.html",
            defaultBehavior: {
                origin: new origins.S3Origin(websiteBucket),
                viewerProtocolPolicy: cf.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
            },
            additionalBehaviors: {
                "/.well-known/apple-app-site-association": {
                    origin: new origins.S3Origin(websiteBucket),
                    viewerProtocolPolicy:
                    cf.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
                    functionAssociations: [
                    {
                        function: aasaContentTypeFix,
                        eventType:
                        cf.FunctionEventType.VIEWER_RESPONSE,
                    },
                    ],
                },
            },
            errorResponses: [
                {
                    httpStatus: 403,
                    responseHttpStatus: 200,
                    responsePagePath: "/index.html",
                    ttl: cdk.Duration.minutes(5),
                },
                {
                    httpStatus: 404,
                    responseHttpStatus: 200,
                    responsePagePath: "/index.html",
                    ttl: cdk.Duration.minutes(5),
                },
            ],
        });
        new s3deploy.BucketDeployment(this, "DeployFisllWebBucketNewDev", {
            sources: [s3deploy.Source.asset("../dist")],
            destinationBucket: websiteBucket,
            distribution,
            distributionPaths: ["/*"],
        });
        new cdk.CfnOutput(this, "CloudFrontURL", {
            value: distribution.domainName,
            description: "fisll new dev",
        });
    }
}

export class FisllStackStaging extends cdk.Stack {
    constructor(scope: Construct, id: string, props?: cdk.StackProps) {
        super(scope, id, props);
        const websiteBucket = new s3.Bucket(this, "FisllWebBucketStaging", {
            blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
            // removalPolicy: cdk.RemovalPolicy.DESTROY, // 
            // autoDeleteObjects: true, // 
        });
        const aasaContentTypeFix = new cf.Function(this,"FisllQAContentTypeFix",{
            code: cf.FunctionCode.fromInline(`
                function handler(event) {
                    var response = event.response;
                    var request = event.request;
                
                    if (request.uri === "/.well-known/apple-app-site-association") {
                    response.headers["content-type"] = {
                        value: "application/json"
                    };
                    }                
                    return response;
                }`),
            }
        );
        const distribution = new cf.Distribution(this, "FisllWebDistribution", {
            defaultRootObject: "index.html",
            defaultBehavior: {
                origin: new origins.S3Origin(websiteBucket),
                viewerProtocolPolicy: cf.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
            },
            additionalBehaviors: {
                "/.well-known/apple-app-site-association": {
                    origin: new origins.S3Origin(websiteBucket),
                    viewerProtocolPolicy:
                    cf.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
                    functionAssociations: [
                    {
                        function: aasaContentTypeFix,
                        eventType:
                        cf.FunctionEventType.VIEWER_RESPONSE,
                    },
                    ],
                },
            },
            errorResponses: [
                {
                    httpStatus: 403,
                    responseHttpStatus: 200,
                    responsePagePath: "/index.html",
                    ttl: cdk.Duration.minutes(5),
                },
                {
                    httpStatus: 404,
                    responseHttpStatus: 200,
                    responsePagePath: "/index.html",
                    ttl: cdk.Duration.minutes(5),
                },
            ],
        });
        new s3deploy.BucketDeployment(this, "DeployFisllWebBucketStaging", {
            sources: [s3deploy.Source.asset("../dist")],
            destinationBucket: websiteBucket,
            distribution,
            distributionPaths: ["/*"],
        });
        new cdk.CfnOutput(this, "CloudFrontURL", {
            value: distribution.domainName,
            description: "fisll staging",
        });
    }
}
