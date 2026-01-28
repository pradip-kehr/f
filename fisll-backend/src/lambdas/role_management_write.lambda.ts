import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createRoleManagementWriteLambda = (scope: Construct, props: any) => {
    const WarmUpRoleManagementWriteLambda = new Rule(scope, 'WarmUpRoleManagementWriteLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const roleManagementWriteFunction = new NodejsFunction(scope, "roleManagementWrite", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(10),
        entry: "src/roleManagement/role-management-write-index.ts",
        functionName: `${props.Environment}-roleManagementWrite`,
        handler: "handler",
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        layers: [props.sharedLayer],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
            forceDockerBundling: false,
        },
        environment: {
            USER_POOL: props.userPool,
            ENVIROMENT: props.Environment,
            APP_SECRET_NAME: props.secret.secretName,
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
        },
    });

    props.secret.grantRead(roleManagementWriteFunction);
    roleManagementWriteFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    roleManagementWriteFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );
    WarmUpRoleManagementWriteLambda.addTarget(new LambdaFunction(roleManagementWriteFunction));

    roleManagementWriteFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    roleManagementWriteFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props?.Environment}-fisll-assets`,
                `arn:aws:s3:::${props?.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    roleManagementWriteFunction.addToRolePolicy(
        new PolicyStatement({
            actions: [
                "cognito-idp:createGroup",
                "cognito-idp:deleteGroup",
                "cognito-idp:updateGroup",
            ],
            resources: [
                `arn:aws:cognito-idp:${props.env?.region}:${props.env?.account}:userpool/${props.userPool}`,
            ],
            effect: Effect.ALLOW,
        })
    );

    const adminRoleManagementWriteDS = props.adminApi.addLambdaDataSource(`${props?.Environment}AdminRoleManagementWriteDataSource`, roleManagementWriteFunction);

    const mutations = [
        "createRole",
        "updateRole",
        "deleteRole",
    ];

    // not used in mobile or admin
    // "recoverRole"
    mutations.forEach(mutation => {
        adminRoleManagementWriteDS.createResolver(mutation, { typeName: "Mutation", fieldName: mutation });
    });

    return roleManagementWriteFunction;
};
