import { RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import { AttributeType, BillingMode, ProjectionType, Table, TableEncryption } from "aws-cdk-lib/aws-dynamodb";
import { Key } from "aws-cdk-lib/aws-kms";

export interface ServiceStackProps extends StackProps {
    Environment: string;
    dynamoKey: Key;
}
export class DynamoDBTableServiceStack extends Stack {
    constructor(scope: Construct, id: string, props: ServiceStackProps) {
        super(scope, id, props);

        // Game Share Table
        // const gameShareTableName = new Table(this, 'game-shares', {
        //     tableName: `${props?.Environment}-game-shares`,
        //     partitionKey: {
        //         name: 'pk',
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: 'sk',
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey
        // });

        // gameShareTableName.addGlobalSecondaryIndex({
        //     indexName: 'user_id-createdAt-index',
        //     partitionKey: { name: 'user_id', type: AttributeType.STRING },
        //     sortKey: { name: 'createdAt', type: AttributeType.STRING },
        //     projectionType: ProjectionType.ALL,
        // });

        // // Reel Like Table
        // const ReelLikeTable = new Table(this, 'reel-likes', {
        //     tableName: `${props?.Environment}-reel-likes`,
        //     partitionKey: {
        //         name: 'reel_id',
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: 'like_id',
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey,
        // });

        // ReelLikeTable.addGlobalSecondaryIndex({
        //     indexName: 'user_id-createdAt-index',
        //     partitionKey: { name: 'user_id', type: AttributeType.STRING },
        //     sortKey: { name: 'createdAt', type: AttributeType.STRING }, // optional
        //     projectionType: ProjectionType.ALL,
        // });
        // ReelLikeTable.addGlobalSecondaryIndex({
        //     indexName: 'createdAt-index',
        //     partitionKey: { name: 'createdAt', type: AttributeType.STRING },
        //     sortKey: { name: 'user_id', type: AttributeType.STRING }, // optional
        //     projectionType: ProjectionType.ALL,
        // });

        // // Reel Share Table
        // const reelShareTableName = new Table(this, 'reel-shares', {
        //     tableName: `${props?.Environment}-reel-shares`,
        //     partitionKey: {
        //         name: 'pk',
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: 'sk',
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey,
        // });

        // reelShareTableName.addGlobalSecondaryIndex({
        //     indexName: 'user_id-createdAt-index',
        //     partitionKey: { name: 'user_id', type: AttributeType.STRING },
        //     sortKey: { name: 'createdAt', type: AttributeType.STRING },
        //     projectionType: ProjectionType.ALL,
        // });

        // // Reel Save Table
        // const reelSaveTableName = new Table(this, 'reel-save', {
        //     tableName: `${props?.Environment}-reel-save`,
        //     partitionKey: {
        //         name: 'pk', // reel_id
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: 'sk', // user_id
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey,
        // });

        // reelSaveTableName.addGlobalSecondaryIndex({
        //     indexName: 'user_id-createdAt-index',
        //     partitionKey: { name: 'user_id', type: AttributeType.STRING },
        //     sortKey: { name: 'createdAt', type: AttributeType.NUMBER }, // optional
        //     projectionType: ProjectionType.ALL,
        // });

        // // Reel View Table
        // const reelViewTable = new Table(this, 'reel-views', {
        //     tableName: `${props?.Environment}-reel-views`,
        //     partitionKey: {
        //         name: 'pk',
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: 'sk',
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey,
        // });

        // reelViewTable.addGlobalSecondaryIndex({
        //     indexName: 'user_id-viewed_at-index',
        //     partitionKey: { name: 'user_id', type: AttributeType.STRING },
        //     sortKey: { name: 'viewed_at', type: AttributeType.STRING },
        //     projectionType: ProjectionType.ALL,
        // });


        // // Notification Table
        // const notificationsTable = new Table(this, props.Environment + "-notifications", {
        //     tableName: props.Environment + "-notifications",
        //     partitionKey: { name: "pk", type: AttributeType.STRING },
        //     sortKey: { name: "sk", type: AttributeType.NUMBER },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryptionKey: props.dynamoKey,
        //     removalPolicy: RemovalPolicy.RETAIN,
        // });

        // notificationsTable.addGlobalSecondaryIndex({
        //     indexName: "user-status-index",
        //     partitionKey: { name: "pk", type: AttributeType.STRING }, // user_id
        //     sortKey: { name: "status", type: AttributeType.STRING }, // unread / read
        //     projectionType: ProjectionType.ALL,
        // });

        // // Notification Rules Table
        // const NotificationRulesTable = new Table(this, 'Notification-Rules', {
        //     tableName: `${props?.Environment}-notification-rules`,
        //     partitionKey: {
        //         name: 'pk',
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: 'sk',
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey,
        // });

        // // Comment Tables
        // const commentTable = new Table(this, 'comments', {
        //     tableName: `${props?.Environment}-comments`,
        //     partitionKey: {
        //         name: 'reel_id',
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: 'comment_id',
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey
        // });

        // commentTable.addGlobalSecondaryIndex({
        //     indexName: 'user_id-comment_id-index',
        //     partitionKey: { name: 'user_id', type: AttributeType.STRING },
        //     sortKey: { name: 'comment_id', type: AttributeType.STRING }, // optional
        //     projectionType: ProjectionType.ALL,
        // });


        // // Comment Like Table
        // const comment_like = new Table(this, 'commentLikes', {
        //     tableName: `${props?.Environment}-comment-likes`,
        //     partitionKey: {
        //         name: 'comment_id',
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: 'like_id',
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey
        // });


        // // Gamification Setting Table
        // const gamificationSettingTable = new Table(this, 'gamification-setting', {
        //     tableName: `${props?.Environment}-gamification-setting`,
        //     partitionKey: {
        //         name: 'pk',
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: 'sk',
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.AWS_MANAGED,
        // });


        // // Sessions Table
        // const sessionsTable = new Table(this, "SessionsTable", {
        //     tableName: `${props?.Environment}-sessions`,
        //     partitionKey: {
        //         name: "pk", // e.g. USER#user_123
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: "sk", // e.g. SESSION#sess_001
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey,
        // });


        // // User Event Table
        // const userEventTable = new Table(this, "UserEventTable", {
        //     tableName: `${props?.Environment}-user-events`,
        //     partitionKey: {
        //         name: "pk", // e.g. USER#user_123
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: "sk", // e.g. SESSION#sess_001
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey,
        // });


        // // User Amplitude Event Table
        // const userAmplitudeEventTable = new Table(this, "UserAmplitudeEventTable", {
        //     tableName: `${props?.Environment}-user-amplitude-event`,
        //     partitionKey: {
        //         name: "pk", // e.g. USER#user_123
        //         type: AttributeType.STRING,
        //     },
        //     sortKey: {
        //         name: "sk", // e.g. SESSION#sess_001
        //         type: AttributeType.STRING,
        //     },
        //     billingMode: BillingMode.PAY_PER_REQUEST,
        //     deletionProtection: true,
        //     pointInTimeRecovery: true,
        //     encryption: TableEncryption.CUSTOMER_MANAGED,
        //     encryptionKey: props.dynamoKey,
        // });

        // user log activity table
        const userLogActivityTable = new Table(this, 'userLogActivityTable', {
            tableName: `${props?.Environment}-user-log-activity`,
            partitionKey: {
                name: 'user_id',
                type: AttributeType.STRING,
            },
            sortKey: {
                name: 'timestamp',
                type: AttributeType.STRING,
            },
            billingMode: BillingMode.PAY_PER_REQUEST,
            deletionProtection: true,
            pointInTimeRecovery: true,
            encryption: TableEncryption.CUSTOMER_MANAGED,
            encryptionKey: props.dynamoKey
        });

    }
}



