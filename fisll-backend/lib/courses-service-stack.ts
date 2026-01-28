import { Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { LayerVersion } from 'aws-cdk-lib/aws-lambda';
import { Effect, PolicyStatement, Role, ServicePrincipal } from "aws-cdk-lib/aws-iam";
import { Duration } from 'aws-cdk-lib';
import { Bucket } from "aws-cdk-lib/aws-s3";
import { GraphqlApi } from 'aws-cdk-lib/aws-appsync';
import { Queue } from 'aws-cdk-lib/aws-sqs';
import { StringParameter } from 'aws-cdk-lib/aws-ssm';
import { Table } from 'aws-cdk-lib/aws-dynamodb';
import { Key } from 'aws-cdk-lib/aws-kms';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import { SecurityGroup, Vpc } from 'aws-cdk-lib/aws-ec2';

import { createStarterProgramsLambda } from '../src/lambdas/starter_programs.lambda';
import { createStarterProgramsWriteLambda } from '../src/lambdas/starter_programs_write.lambda';
import { createReferralEvidenceVideoConverterLambda } from '../src/lambdas/referral_evidence_video_converter.lambda';
import { createCourseTaskVideoConverterLambda } from '../src/lambdas/course_task_video_converter.lambda';
import { createDailyCourseTaskNotificationExpireLambda } from '../src/lambdas/daily_course_task_notification_expire.lambda';
import { createDailyCourseTaskNotificationLambda } from '../src/lambdas/daily_course_task_notification.lambda';
import { createQuestionnaireLambda } from '../src/lambdas/questionnaire.lambda';
import { createQuestionnaireDocumentConverterLambda } from '../src/lambdas/questionnaire_document_converter.lambda';
import { createModuleSectionLambda } from '../src/lambdas/module_section.lambda';
import { createModuleSectionWriteLambda } from '../src/lambdas/module_section_write.lambda';
import { createCourseVideoConverterLambda } from '../src/lambdas/course_video_converter.lambda';
import { createCourseProgressLambda } from '../src/lambdas/course_progress.lambda';
import { createCourseModuleLambda } from '../src/lambdas/course_module.lambda';
import { createCourseModuleWriteLambda } from '../src/lambdas/course_module_write.lambda';
import { createCourseModuleReviewLambda } from '../src/lambdas/course_module_review.lambda';
import { createCoursesLambda } from '../src/lambdas/courses.lambda';
import { createCoursesWriteLambda } from '../src/lambdas/courses_write.lambda';
import { createCourseMetadataLambda } from '../src/lambdas/course_metadata.lambda';
import { createCourseAdminWriteLambda } from '../src/lambdas/course_admin_write.lambda';
import { createCoursesBackgroundWorkerLambda } from '../src/lambdas/courses_background_worker.lambda';

export interface ServiceStackProps extends StackProps {
    userPool: string;
    graphqlApiId: string;
    ADMIN_GRAPHQL_API: string;
    Environment: string;
    clusterId: string;
    deepLinkPreviewUrl: string;
    profileDomain: string;
    streamingURL: string;
    dynamoKey: Key;
    vpcId: string;
    redisSGId: string;
}

export class CoursesServiceStack extends Stack {
    constructor(scope: Construct, id: string, props: ServiceStackProps) {
        super(scope, id, props);

        // BUCKET
        const streamingBucket = Bucket.fromBucketArn(this, 'streamingBucket', `arn:aws:s3:::${props.Environment}-fisll-video-streaming`);
        const uploadBucket = Bucket.fromBucketArn(this, 'updalodBucket', `arn:aws:s3:::${props.Environment}-fisll-video-upload`);

        const secret = Secret.fromSecretNameV2(
            this,
            'secret',
            `${props.Environment}/fisll/secret`
        );

        // DYNAMO TABLES
        const notification_table = Table.fromTableArn(
            this,
            "ImportedNotificationsTable",
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-notifications`
        );
        const gameShareTable = Table.fromTableArn(
            this,
            "ImportedGameShareTable",
            `arn:aws:dynamodb:${props.env?.region}:${props.env?.account}:table/${props.Environment}-game-shares`
        );

        const api = GraphqlApi.fromGraphqlApiAttributes(this, "t", {
            graphqlApiId: props.graphqlApiId,
        });
        const adminApi = GraphqlApi.fromGraphqlApiAttributes(this, "a", {
            graphqlApiId: props.ADMIN_GRAPHQL_API,
        });

        // QUEUE
        const customLogQueue = Queue.fromQueueArn(this, 'customLogQueue',
            `arn:aws:sqs:${props.env?.region}:${props.env?.account}:${props.Environment}-customLogQueue`);
        const gamificationLevelQueue = Queue.fromQueueArn(this, 'gamificationLevelQueue',
            `arn:aws:sqs:${props.env?.region}:${props.env?.account}:${props.Environment}-gamiFicationLevelQueue`);
        const backgroundQueue = new Queue(this, 'BackgroundQueue', {
            visibilityTimeout: Duration.seconds(960),
        });

        const layerArn = StringParameter.valueForStringParameter(
            this,
            `/layers/shared-nodejs/${props.Environment}`
        );
        const vpc = Vpc.fromLookup(this, 'ImportedVpc', {
            vpcId: props?.vpcId,
        });
        const existingRedisSG = SecurityGroup.fromSecurityGroupId(this, "ImportedRedisSG",
            props?.redisSGId || "",
            { mutable: false, }
        );
        const sharedLayer = LayerVersion.fromLayerVersionArn(this, "SharedLayerImported", layerArn);
 
        const mediaConvertRole = new Role(this, "MediaConvertRole", {
            assumedBy: new ServicePrincipal("mediaconvert.amazonaws.com"),
        });

        mediaConvertRole.addToPolicy(
            new PolicyStatement({
                actions: ["s3:GetObject", "s3:PutObject"],
                resources: [
                    uploadBucket.bucketArn + "/*",
                    streamingBucket.bucketArn + "/*",
                ],
            })
        );
        mediaConvertRole.addToPolicy(
            new PolicyStatement({
                actions: ["mediaconvert:*"],
                resources: ["*"],
                effect: Effect.ALLOW,
            })
        );

        const commonLambdaProps: any = {
            ...props,
            api,
            adminApi,
            sharedLayer,
            vpc,
            securityGroup: existingRedisSG,
            gameShareTable,
            uploadBucket,
            streamingBucket,
            notification_table,
            customLogQueue,
            gamificationLevelQueue,
            secret,
            mediaConvertRole,
            dynamoKey: props.dynamoKey,
            backgroundQueue: backgroundQueue
        };

        /**
         * 
         * COURSES BACKGROUND WORKER LAMBDA
         */
        createCoursesBackgroundWorkerLambda(this, commonLambdaProps);

        /**
         * 
         * COURSES LAMBDA
         */
        createCoursesLambda(this, commonLambdaProps);

        /**
         * 
         * COURSES WRITE LAMBDA
         */
        createCoursesWriteLambda(this, commonLambdaProps);

        /**
         * 
         * COURSE METADATA LAMBDA
         */
        createCourseMetadataLambda(this, commonLambdaProps);

        /**
         * 
         * COURSE ADMIN WRITE LAMBDA
         */
        createCourseAdminWriteLambda(this, commonLambdaProps);

        /**
         * 
         * COURSE MODULE LAMBDA
         */
        createCourseModuleLambda(this, commonLambdaProps);

        /**
         * 
         * COURSE MODULE WRITE LAMBDA
         */
        createCourseModuleWriteLambda(this, commonLambdaProps);

        /**
         * 
         * COURSE MODULE REVIEW LAMBDA
         */
        createCourseModuleReviewLambda(this, commonLambdaProps);


        /**
         * 
         * COURSE PROGRESS LAMBDA
         */
        createCourseProgressLambda(this, commonLambdaProps);


        /**
         * 
         * MODULE SECTION LAMBDA
         */
        createModuleSectionLambda(this, commonLambdaProps);

        /**
         * 
         * MODULE SECTION WRITE LAMBDA
         */
        createModuleSectionWriteLambda(this, commonLambdaProps);

        /**
         * 
         * COURSE VIDEO CONVERTER LAMBDA
         */
        createCourseVideoConverterLambda(this, commonLambdaProps);

        /**
         * 
         * QUESTIONNAIRE LAMBDA
         */
        createQuestionnaireLambda(this, commonLambdaProps);

        /**
         * 
         * QUESTIONNAIRE DOCUMENT CONVERTER LAMBDA
         */
        createQuestionnaireDocumentConverterLambda(this, commonLambdaProps);


        /**
         * STARTER PROGRAM LAMBDA
         */
        createStarterProgramsLambda(this, commonLambdaProps);

        /**
         * 
         * STARTER PROGRAM WRITE LAMBDA
         */
        createStarterProgramsWriteLambda(this, commonLambdaProps);


        /**
         * 
         * DAILY COURSE TASK NOTIFICATION LAMBDA
         */
        createDailyCourseTaskNotificationLambda(this, commonLambdaProps);


        /**
         * 
         * DAILY COURSE TASK NOTIFICATION EXPIRE LAMBDA
         */
        createDailyCourseTaskNotificationExpireLambda(this, commonLambdaProps);


        /**
         * 
         * COURSE TASK VIDEO CONVERTER LAMBDA
         */
        createCourseTaskVideoConverterLambda(this, commonLambdaProps);


        /**
         * 
         * REFERRAL EVIDENCE VIDEO CONVERTER LAMBDA
         */
        createReferralEvidenceVideoConverterLambda(this, commonLambdaProps);
    }
}
