import { Stack, Duration, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { LayerVersion, Runtime, Tracing } from 'aws-cdk-lib/aws-lambda';
import { Effect, ManagedPolicy, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Rule, Schedule } from 'aws-cdk-lib/aws-events';
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets';
import { GraphqlApi } from 'aws-cdk-lib/aws-appsync';
import { StringParameter } from 'aws-cdk-lib/aws-ssm';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import { SecurityGroup, Vpc } from 'aws-cdk-lib/aws-ec2';

export interface ServiceStackProps extends StackProps {
    graphqlApiId: string;
    ADMIN_GRAPHQL_API: string;
    Environment: string;
    clusterId: string;
    deepLinkPreviewUrl: string,
    streamingURL: string,
    profileDomain: string
    vpcId: string;
    redisSGId: string;

}

export class NfcTagsStackService extends Stack {
    constructor(scope: Construct, id: string, props: ServiceStackProps) {
        super(scope, id, props);
        const api = GraphqlApi.fromGraphqlApiAttributes(this, "t", {
            graphqlApiId: props?.graphqlApiId,
        })
        const adminApi = GraphqlApi.fromGraphqlApiAttributes(this, "admin", {
            graphqlApiId: props?.ADMIN_GRAPHQL_API,
        })
        const WarmUpNfcTagsLambda = new Rule(this, 'WarmUpNfcTagsLambda', {
            schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
        });
        const layerArn = StringParameter.valueForStringParameter(this, `/layers/shared-nodejs/${props.Environment}`);
        const sharedLayer = LayerVersion.fromLayerVersionArn(this, "SharedLayerImported", layerArn);
        const secretManager = Secret.fromSecretNameV2(this, 'secret', `${props.Environment}/fisll/secret`);

        const vpc = Vpc.fromLookup(this, 'ImportedVpc', {
            vpcId: props?.vpcId,
        });
        const existingRedisSG = SecurityGroup.fromSecurityGroupId(this, "ImportedRedisSG",
            props?.redisSGId || "",
            { mutable: false, }
        );
        const nfcTagsHandler = new NodejsFunction(this, 'nfcTags', {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(15),
            memorySize: 512,
            entry: "src/nfctags/index.ts",
            functionName: this.node.id,
            handler: "handler",
            layers: [sharedLayer],
            tracing: Tracing.ACTIVE,
            vpc,
            securityGroups: [existingRedisSG],
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
            },
            environment: {
                FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
                DEEP_LINK_PREVIEW_URL: props?.deepLinkPreviewUrl,
                VIDEO_STREAMING_DISTRIBUTION_DOMAIN: props.streamingURL,
                PROFILE_DOMAIN: props.profileDomain,
                APP_SECRET_NAME: secretManager.secretName,
                // DB_CLUSTER_ENDPOINT: props?.clusterEndpoint,
                // BRANCH_SECRET: props.branch_secret,
                // BRANCH_KEY: props.branch_key,
            },
        });
        secretManager.grantRead(nfcTagsHandler);
        nfcTagsHandler.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        nfcTagsHandler.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );

        WarmUpNfcTagsLambda.addTarget(new LambdaFunction(nfcTagsHandler));
        nfcTagsHandler.addToRolePolicy(
            new PolicyStatement({
                actions: ['dsql:DbConnectAdmin', 'dsql:GetCluster'],
                resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        nfcTagsHandler.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [`arn:aws:s3:::${props?.Environment}-fisll-assets`, `arn:aws:s3:::${props?.Environment}-fisll-assets/*`],
                effect: Effect.ALLOW,
            })
        );

        const adminNfcTagsAPI = adminApi.addLambdaDataSource(`${props?.Environment}AdminNfcTagsHandler`, nfcTagsHandler);
        const mobileNfcTagsAPI = api.addLambdaDataSource(`${props?.Environment}MobileNfcTagsHandler`, nfcTagsHandler);
        adminNfcTagsAPI.createResolver("createNfcTag", {
            typeName: "Mutation",
            fieldName: "createNfcTag",
        });

        adminNfcTagsAPI.createResolver("updateNfcTag", {
            typeName: "Mutation",
            fieldName: "updateNfcTag",
        });

        adminNfcTagsAPI.createResolver("deleteNfcTag", {
            typeName: "Mutation",
            fieldName: "deleteNfcTag",
        });

        adminNfcTagsAPI.createResolver("validateNfcTag", {
            typeName: "Mutation",
            fieldName: "validateNfcTag",
        });
        mobileNfcTagsAPI.createResolver("validateNfcTag", {
            typeName: "Mutation",
            fieldName: "validateNfcTag",
        });
        adminNfcTagsAPI.createResolver("getNfcTags", {
            typeName: "Query",
            fieldName: "getNfcTags",
        });

        adminNfcTagsAPI.createResolver("getNfcTagDetail", {
            typeName: "Query",
            fieldName: "getNfcTagDetail",
        });
    }
}
