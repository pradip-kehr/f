import { Construct } from "constructs";
import { Duration, } from "aws-cdk-lib";
import { Effect, ManagedPolicy, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { LayerVersion, Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Stack, StackProps } from "aws-cdk-lib";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { GraphqlApi } from "aws-cdk-lib/aws-appsync";
import { StringParameter } from 'aws-cdk-lib/aws-ssm';
import { Secret } from "aws-cdk-lib/aws-secretsmanager";
import { SecurityGroup, Vpc } from "aws-cdk-lib/aws-ec2";

export interface TenantServiceStackProps extends StackProps {
    userPool: string;
    TenantApi: string;
    ADMIN_GRAPHQL_API: string;
    Environment: string;
    // clusterEndpoint: string;
    clusterId?: string;
    profileDomain: string;
    vpcId: string;
    redisSGId: string;
}

export class TenantServiceStack extends Stack {
    constructor(scope: Construct, id: string, props: TenantServiceStackProps) {
        super(scope, id, props);

        const adminApi = GraphqlApi.fromGraphqlApiAttributes(this, "t", {
            graphqlApiId: props.ADMIN_GRAPHQL_API,
        });
        const layerArn = StringParameter.valueForStringParameter(
            this,
            `/layers/shared-nodejs/${props.Environment}`
        ); const sharedLayer = LayerVersion.fromLayerVersionArn(this, "SharedLayerImported", layerArn);

        const secretManager = Secret.fromSecretNameV2(this, 'secret', `${props.Environment}/fisll/secret`);
        const vpc = Vpc.fromLookup(this, 'ImportedVpc', {
            vpcId: props?.vpcId,
        });
        const existingRedisSG = SecurityGroup.fromSecurityGroupId(this, "ImportedRedisSG",
            props?.redisSGId || "",
            { mutable: false, }
        );
        const tenantFunction = new NodejsFunction(this, "tenant", {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(10),
            entry: "src/setup/tenant.ts",
            functionName: this.node.id + "-tenant",
            handler: "handler",
            layers: [sharedLayer],
            tracing: Tracing.ACTIVE,
            vpc,
            securityGroups: [existingRedisSG],
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
            },
            environment: {
                // TENANT_TABLE: props.Environment + "-tenant",
                // TENANT_HISTORY_TABLE: props.Environment + "-tenant-user-history",
                // USER_MANAGEMENT_TABLE: props.Environment + "-user-management",
                USER_POOL: props.userPool,
                ENVIROMENT: props.Environment,
                // DB_CLUSTER_ENDPOINT: props.clusterEndpoint,
                PROFILE_DOMAIN: props.profileDomain,
                APP_SECRET_NAME: secretManager.secretName,
                FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
                // PINPOINT_APP_ID: "",
                // BUKCET_NAME: props.Environment + "-hoan-my-assets",
            },
        });

        secretManager.grantRead(tenantFunction);

        tenantFunction.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        tenantFunction.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );
        tenantFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        tenantFunction.addToRolePolicy(
            new PolicyStatement({
                actions: [
                    "cognito-idp:adminAddUserToGroup",
                    "cognito-idp:AdminCreateUser",
                    "cognito-idp:AdminUpdateUserAttributes",
                    "cognito-idp:AdminDisableUser",
                    "cognito-idp:AdminEnableUser",
                ],
                resources: [
                    `arn:aws:cognito-idp:${props.env?.region}:${props.env?.account}:userpool/${props.userPool}`,
                ],
                effect: Effect.ALLOW,
            })
        );
        tenantFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [
                    `arn:aws:s3:::${props.Environment}-fisll-assets`,
                    `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
                ],
                effect: Effect.ALLOW,
            })
        );
        const tenantDS = adminApi.addLambdaDataSource(`${props?.Environment}tenantDataSource`, tenantFunction);
        tenantDS.createResolver("getTenants", {
            typeName: "Query",
            fieldName: "getTenants",
        });
        tenantDS.createResolver("createTenant", {
            typeName: "Mutation",
            fieldName: "createTenant",
        });
        tenantDS.createResolver("updateTenant", {
            typeName: "Mutation",
            fieldName: "updateTenant",
        });
        tenantDS.createResolver("deleteTenant", {
            typeName: "Mutation",
            fieldName: "deleteTenant",
        });
        tenantDS.createResolver("recoverTenant", {
            typeName: "Mutation",
            fieldName: "recoverTenant",
        });
    }
}
