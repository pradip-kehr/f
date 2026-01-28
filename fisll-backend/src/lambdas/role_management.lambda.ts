import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";

export const createRoleManagementLambda = (scope: Construct, props: any) => {
    const WarmUpRoleManagementLambda = new Rule(scope, 'WarmUpRoleManagementLambda', {
        schedule: Schedule.rate(Duration.minutes(1)), // every 1 minutes
    });

    const roleManagementFunction = new NodejsFunction(scope, "roleManagement", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(10),
        entry: "src/roleManagement/index.ts",
        functionName: `${props.Environment}-roleManagement`,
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

    props.secret.grantRead(roleManagementFunction);
    roleManagementFunction.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    roleManagementFunction.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );
    WarmUpRoleManagementLambda.addTarget(new LambdaFunction(roleManagementFunction));

    roleManagementFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [`arn:aws:dsql:${props.env?.region}:${props.env?.account}:cluster/${props.clusterId}`],
            effect: Effect.ALLOW,
        })
    );

    roleManagementFunction.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props?.Environment}-fisll-assets`,
                `arn:aws:s3:::${props?.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    roleManagementFunction.addToRolePolicy(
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

    const adminRoleManagementDS = props.adminApi.addLambdaDataSource(`${props?.Environment}AdminRoleManagementDataSource`, roleManagementFunction);

    const queries = [
        "getRoles",
        "getRoleModulesList",
        "getInstructorData"
    ];

    queries.forEach(query => {
        adminRoleManagementDS.createResolver(query, { typeName: "Query", fieldName: query });
    });

    return roleManagementFunction;
};
