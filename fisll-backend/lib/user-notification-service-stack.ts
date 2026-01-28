import { Duration, Stack, StackProps } from "aws-cdk-lib";
import { GraphqlApi } from "aws-cdk-lib/aws-appsync";
import { Table } from "aws-cdk-lib/aws-dynamodb";
import { SecurityGroup, Vpc } from "aws-cdk-lib/aws-ec2";
import { Rule, RuleTargetInput, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Effect, ManagedPolicy, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Key } from "aws-cdk-lib/aws-kms";
import { LayerVersion, Runtime, Tracing } from "aws-cdk-lib/aws-lambda";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Secret } from "aws-cdk-lib/aws-secretsmanager";
import { StringParameter } from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";

export interface ServiceStackProps extends StackProps {
    Environment: string;
    userPool: string;
    graphqlApiId: string;
    ADMIN_GRAPHQL_API: string;
    clusterId: string;
    vpcId: string;
    redisSGId: string;
    dynamoKey: Key

}
export class UserNotificationServiceStack extends Stack {
    constructor(scope: Construct, id: string, props: ServiceStackProps) {
        super(scope, id, props);

        const api = GraphqlApi.fromGraphqlApiAttributes(this, "t", {
            graphqlApiId: props.graphqlApiId,
        });
        const adminApi = GraphqlApi.fromGraphqlApiAttributes(this, "admin", {
            graphqlApiId: props.ADMIN_GRAPHQL_API,
        });
        const WarmUpUserNotificationLambda = new Rule(this, "WarmUpUserNotificationLambda", {
            schedule: Schedule.rate(Duration.minutes(1)), // every 5 minutes
        });

        // Dynamo Tables
        const notificationsTableName = `${props.Environment}-notifications`;
        const NotificationRulesTable = Table.fromTableArn(this, "ImportedNotificationRulesTable", `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-notification-rules`);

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
        const UserNotificationFunction = new NodejsFunction(this, `${props.Environment}userNotification`, {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(10),
            memorySize: 512,
            entry: "src/notification/index.ts",
            functionName: this.node.id + "-userNotification",
            handler: "handler",
            layers: [sharedLayer],
            tracing: Tracing.ACTIVE,
            vpc,
            securityGroups: [existingRedisSG],
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
            },
            environment: {
                ENVIROMENT: props.Environment,
                USER_POOL: props.userPool,
                NOTIFICATIONS_TABLE: notificationsTableName,
                NOTIFICATION_RULES_TABLE: NotificationRulesTable.tableName,
                APP_SECRET_NAME: secretManager.secretName,
                FISLL_ASSETS_BUCKET: `${props.Environment}-fisll-assets`,
                // DB_CLUSTER_ENDPOINT: props?.clusterEndpoint,
                // FIREBASE_DEVICE_TOKEN: props.firebaseDeviceToken || "",
                // FIREBASE_PRIVATE_KEY_ID: props.firebase_private_key_id,
                // FIREBASE_PRIVATE_KEY: props.firebase_private_key,
                // FIREBASE_CLIENT_EMAIL: props.firebase_client_email,
                // FIREBASE_CLIENT_ID: props.firebase_client_id,
            },
        });
        secretManager.grantRead(UserNotificationFunction);
        const CronNotificationFunction = new NodejsFunction(this, `${props.Environment}CronNotificationFunction`, {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(10),
            memorySize: 512,
            entry: "src/notification/notificationCronFunction.ts",
            functionName: this.node.id,
            handler: "handler",
            layers: [sharedLayer],
            vpc,
            securityGroups: [existingRedisSG],
            bundling: {
                externalModules: ['sequelize', 'pg', 'pg-hstore'],
            },
            environment: {
                ENVIROMENT: props.Environment,
                USER_POOL: props.userPool,
                NOTIFICATIONS_TABLE: notificationsTableName,
                NOTIFICATION_RULES_TABLE: NotificationRulesTable.tableName,
                APP_SECRET_NAME: secretManager.secretName,
                // DB_CLUSTER_ENDPOINT: props?.clusterEndpoint,
                // FIREBASE_DEVICE_TOKEN: props.firebaseDeviceToken || "",
                // FIREBASE_PRIVATE_KEY_ID: props.firebase_private_key_id,
                // FIREBASE_PRIVATE_KEY: props.firebase_private_key,
                // FIREBASE_CLIENT_EMAIL: props.firebase_client_email,
                // FIREBASE_CLIENT_ID: props.firebase_client_id,
            },
        });
        secretManager.grantRead(CronNotificationFunction);
        UserNotificationFunction.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        UserNotificationFunction.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );

        props.dynamoKey.grantEncryptDecrypt(UserNotificationFunction);
        props.dynamoKey.grantEncryptDecrypt(CronNotificationFunction);
        WarmUpUserNotificationLambda.addTarget(new LambdaFunction(UserNotificationFunction));
        const notificationsTable = Table.fromTableArn(this, "ImportedNotificationsTable", `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${notificationsTableName}`);
        notificationsTable.grantReadWriteData(UserNotificationFunction);
        NotificationRulesTable.grantReadWriteData(UserNotificationFunction);
        props.dynamoKey.grantEncryptDecrypt(UserNotificationFunction);
        UserNotificationFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )
        UserNotificationFunction.addToRolePolicy(
            new PolicyStatement({
                actions: [
                    "s3:*Object", "s3:ListBucket", "s3:ListObjectsV2",
                ],
                resources: [`arn:aws:s3:::${props.Environment}-fisll-assets`, `arn:aws:s3:::${props.Environment}-fisll-assets/*`],
                effect: Effect.ALLOW,
            })
        )
        notificationsTable.grantReadWriteData(CronNotificationFunction);
        NotificationRulesTable.grantReadWriteData(CronNotificationFunction);
        props.dynamoKey.grantEncryptDecrypt(CronNotificationFunction);
        CronNotificationFunction.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        // Every 5 Minute
        // new Rule(this, "Every5MinutesNotifications", {
        //     schedule: Schedule.rate(Duration.minutes(5)), // 8:30 AM IST
        //     targets: [new LambdaFunction(CronNotificationFunction, { event: RuleTargetInput.fromObject({ frequency: "daily",source: "notification" }) })],
        // });

        // Daily
        new Rule(this, "DailyNotifications", {
            schedule: Schedule.cron({ minute: "0", hour: "3" }), // 8:30 AM IST
            targets: [new LambdaFunction(CronNotificationFunction, { event: RuleTargetInput.fromObject({ frequency: "daily", source: "notification" }) })],
        });

        // Weekly
        new Rule(this, "WeeklyNotifications", {
            schedule: Schedule.cron({ minute: "0", hour: "3", weekDay: "1" }),
            targets: [new LambdaFunction(CronNotificationFunction, { event: RuleTargetInput.fromObject({ frequency: "weekly", source: "notification" }) })],
        });

        // Monthly
        new Rule(this, "MonthlyNotifications", {
            schedule: Schedule.cron({ minute: "0", hour: "3", day: "1" }),
            targets: [new LambdaFunction(CronNotificationFunction, { event: RuleTargetInput.fromObject({ frequency: "monthly", source: "notification" }) })],
        });

        const tenantUserDS: any = api.addLambdaDataSource(`${props.Environment}MobileUserNotificationDataSource`, UserNotificationFunction);
        const adminTenantUserDS: any = adminApi.addLambdaDataSource(`${props.Environment}AdminUserNotificationDataSource`, UserNotificationFunction);
        tenantUserDS.createResolver("getUserNotificationsResolver", {
            typeName: "Query",
            fieldName: "getUserNotifications",
        });
        tenantUserDS.createResolver("readNotificationResolver", {
            typeName: "Query",
            fieldName: "readNotification",
        });
        tenantUserDS.createResolver("sendNotificationToUserOrGroup", {
            typeName: "Mutation",
            fieldName: "sendNotificationToUserOrGroup",
        });
        adminTenantUserDS.createResolver("getUserNotificationsResolver", {
            typeName: "Mutation",
            fieldName: "AddNotificationRules",
        });
        adminTenantUserDS.createResolver("getNotificationRulesResolver", {
            typeName: "Query",
            fieldName: "getNotificationRules",
        });
        adminTenantUserDS.createResolver("deleteNotificationRuleResolver", {
            typeName: "Query",
            fieldName: "deleteNotificationRule",
        });
        adminTenantUserDS.createResolver("sendNotificationToUserOrGroup", {
            typeName: "Mutation",
            fieldName: "sendNotificationToUserOrGroup",
        });
    }
}
