import { Duration, Stack, StackProps } from "aws-cdk-lib";
import { Effect, ManagedPolicy, PolicyStatement, ServicePrincipal } from "aws-cdk-lib/aws-iam";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { LogGroup, LogGroupClass } from "aws-cdk-lib/aws-logs";
import { Queue } from "aws-cdk-lib/aws-sqs";
import { Construct } from "constructs";
import { Tracing } from "aws-cdk-lib/aws-lambda";

export interface CloudWatchLogServiceStackProps extends StackProps {
    userPool: string;
    Environment: string;
}

export class CloudWatchLogServiceStack extends Stack {
    constructor(scope: Construct, id: string, props: CloudWatchLogServiceStackProps) {
        super(scope, id, props);
        // const warmUpLambda = new Rule(this, 'WarmUpLambda', {
        //     schedule: Schedule.rate(Duration.minutes(3)), // every 5 minutes
        // });
        // Central log group
        const centralLogGroup = new LogGroup(this, "CentralLogGroup", {
            logGroupName: `/centralized/${props.Environment}/app/eventlogs`,
            logGroupClass: LogGroupClass.STANDARD,
        });
        const customLogQueue = new Queue(this, 'customLogQueue', {
            queueName: `${props.Environment}-customLogQueue`,
            visibilityTimeout: Duration.seconds(60),
        });
        const cloudWatchLogHandler = new NodejsFunction(this, 'cloudWatchLogHandler', {
            memorySize: 512,
            runtime: Runtime.NODEJS_20_X,
            entry: "src/cloudwatchlog/index.ts",
            functionName: this.node.id,
            handler: "handler",
            tracing: Tracing.ACTIVE,
            environment: {
                ENVIRONMENT: props.Environment,
                USER_POOL: props.userPool,
                LOG_GROUP_NAME: centralLogGroup.logGroupName,
                QUEUE_URL: customLogQueue.queueUrl,
            }
        });

        cloudWatchLogHandler.addToRolePolicy(new PolicyStatement({
            actions: [
                'xray:PutTraceSegments',
                'xray:PutTelemetryRecords'
            ],
            resources: ['*'],
        }));
        cloudWatchLogHandler.role?.addManagedPolicy(
            ManagedPolicy.fromAwsManagedPolicyName('AWSXrayWriteOnlyAccess'),
        );
        
        // warmUpLambda.addTarget(new LambdaFunction(cloudWatchLogHandler));
        centralLogGroup.grantWrite(cloudWatchLogHandler);
        cloudWatchLogHandler.addEventSource(new SqsEventSource(customLogQueue));

        // 🔑 Allow CloudWatch Logs to invoke this Lambda
        cloudWatchLogHandler.addPermission("AllowCWLogsInvoke", {
            principal: new ServicePrincipal("logs.amazonaws.com"),
            action: "lambda:InvokeFunction",
            sourceArn: `arn:aws:logs:${props.env?.region}:${props.env?.account}:log-group:${centralLogGroup.logGroupName}:*`,
        });

        // 🔑 ADDITIONAL: Grant permission for specific log groups from other services
        cloudWatchLogHandler.addPermission("AllowLambdaLogGroupsInvoke", {
            principal: new ServicePrincipal("logs.amazonaws.com"),
            action: "lambda:InvokeFunction",
            sourceArn: `arn:aws:logs:${props.env?.region}:${props.env?.account}:log-group:/aws/lambda/*:*`,
        });

        // Also add IAM policy for broader permissions
        cloudWatchLogHandler.addToRolePolicy(new PolicyStatement({
            effect: Effect.ALLOW,
            actions: [
                "logs:CreateLogGroup",
                "logs:CreateLogStream",
                "logs:PutLogEvents",
                "logs:DescribeLogGroups"
            ],
            resources: ["*"],
        }));
    }
}
