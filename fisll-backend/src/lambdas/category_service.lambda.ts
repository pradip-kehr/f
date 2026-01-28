import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { Effect, PolicyStatement, ManagedPolicy } from "aws-cdk-lib/aws-iam";

export const createCategoryServiceLambda = (scope: Construct, props: any) => {
    const categoryServiceLambda = new NodejsFunction(scope, "CategoryService", {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.minutes(15),
        entry: "src/categoryService/index.ts",
        functionName: props.Environment + "-category",
        layers: [props.sharedLayer],
        tracing: Tracing.ACTIVE,
        vpc: props.vpc,
        securityGroups: [props.securityGroup],
        bundling: {
            externalModules: ['sequelize', 'pg', 'pg-hstore'],
        },
        environment: {
            APP_SECRET_NAME: props.secret.secretName,
            FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
        },
    });

    props.secret.grantRead(categoryServiceLambda);

    categoryServiceLambda.addToRolePolicy(new PolicyStatement({
        actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords'
        ],
        resources: ['*'],
    }));
    categoryServiceLambda.role?.addManagedPolicy(
        ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
    );

    categoryServiceLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
            resources: [
                `arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`,
            ],
            effect: Effect.ALLOW,
        })
    );

    categoryServiceLambda.addToRolePolicy(
        new PolicyStatement({
            actions: ["s3:*Object", "s3:ListBucket", "s3:ListObjectsV2"],
            resources: [
                `arn:aws:s3:::${props.Environment}-fisll-assets`,
                `arn:aws:s3:::${props.Environment}-fisll-assets/*`,
            ],
            effect: Effect.ALLOW,
        })
    );

    const adminCategoryServiceDS = props.adminApi.addLambdaDataSource(`${props.Environment}AdminCategoryServiceDataSource`, categoryServiceLambda);

    const queries = [
        "deleteCategory",
        "getCategoryAdminList",
    ];

    const mutations = [
        "createCategory",
        "updateCategory",
    ];

    queries.forEach((query) => {
        adminCategoryServiceDS.createResolver(query, { typeName: "Query", fieldName: query, });
    });

    mutations.forEach((mutation) => {
        adminCategoryServiceDS.createResolver(mutation, { typeName: "Mutation", fieldName: mutation, });
    });

    return categoryServiceLambda;
};
