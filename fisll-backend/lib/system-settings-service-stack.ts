import { Stack, StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import { LayerVersion } from "aws-cdk-lib/aws-lambda";
import { GraphqlApi } from "aws-cdk-lib/aws-appsync";
import { Queue } from "aws-cdk-lib/aws-sqs";
import { StringParameter } from "aws-cdk-lib/aws-ssm";
import { Table } from "aws-cdk-lib/aws-dynamodb";
import { Secret } from "aws-cdk-lib/aws-secretsmanager";
import { Key } from "aws-cdk-lib/aws-kms";
import { SecurityGroup, Vpc } from "aws-cdk-lib/aws-ec2";

import { createDashboardLambda } from "../src/lambdas/dashboard.lambda";
import { createDashboardAnalyticsLambda } from "../src/lambdas/dashboard_analytics.lambda";
import { createRoleManagementLambda } from "../src/lambdas/role_management.lambda";
import { createRoleManagementWriteLambda } from "../src/lambdas/role_management_write.lambda";
import { createPrayLambda } from "../src/lambdas/pray.lambda";
import { createCategoryServiceLambda } from "../src/lambdas/category_service.lambda";
import { createSystemSettingsLambda } from "../src/lambdas/system_settings.lambda";

export interface SystemSettingsStackProps extends StackProps {
    graphqlApiId: string;
    ADMIN_GRAPHQL_API: string;
    Environment: string;
    clusterId: string;
    profileDomain: string;
    streamingURL: string;
    userPool: string;
    dynamoKey: Key;
    vpcId: string;
    redisSGId: string;
}

export class SystemSettingsServiceStack extends Stack {
    constructor(scope: Construct, id: string, props: SystemSettingsStackProps) {
        super(scope, id, props);

        const api = GraphqlApi.fromGraphqlApiAttributes(this, "t", {
            graphqlApiId: props.graphqlApiId,
        });
        const adminApi = GraphqlApi.fromGraphqlApiAttributes(this, "admin", {
            graphqlApiId: props.ADMIN_GRAPHQL_API,
        });

        // DYNAMO TABLE
        const reelLikeTable = Table.fromTableArn(this, "ImportedReelLikeTable", `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-reel-likes`);

        // QUEUE
        const customLogQueue = Queue.fromQueueArn(this, 'customLogQueue',
            `arn:aws:sqs:${props.env?.region}:${props.env?.account}:${props.Environment}-customLogQueue`);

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

        const commonLambdaProps = {
            ...props,
            api,
            adminApi,
            sharedLayer,
            vpc,
            securityGroup: existingRedisSG,
            customLogQueue,
            secret: secretManager,
            reelLikeTable,
        };

        /**
         * 
         * SYSTEM SETTINGS LAMBDA
         */
        createSystemSettingsLambda(this, commonLambdaProps);

        /**
         * 
         * CATEGORY SERVICE LAMBDA
         */
        createCategoryServiceLambda(this, commonLambdaProps);

        /**
         * 
         * PRAY LAMBDA
         */
        createPrayLambda(this, commonLambdaProps);

        /**
         * 
         * ROLE MANAGEMENT LAMBDA
         */
        createRoleManagementLambda(this, commonLambdaProps);

        /**
         * 
         * ROLE MANAGEMENT WRITE LAMBDA
         */
        createRoleManagementWriteLambda(this, commonLambdaProps);


        /**
         * 
         * DASHBOARD LAMBDA
         */
        createDashboardLambda(this, commonLambdaProps);

        /**
         * 
         * DASHBOARD ANALYTICS LAMBDA
         */
        createDashboardAnalyticsLambda(this, commonLambdaProps);
    }
}
