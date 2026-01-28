import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as cognito from "aws-cdk-lib/aws-cognito";
import { aws_lambda_nodejs as lambda } from "aws-cdk-lib";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import {
    PolicyStatement,
    Effect,
} from "aws-cdk-lib/aws-iam";
import { SecurityGroup, Vpc } from "aws-cdk-lib/aws-ec2";
import { Secret } from "aws-cdk-lib/aws-secretsmanager";
import { Table } from "aws-cdk-lib/aws-dynamodb";
import { Key } from "aws-cdk-lib/aws-kms";
import * as sqs from "aws-cdk-lib/aws-sqs";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";


export interface BaseStackProps extends cdk.StackProps {
    Environment: string;
    userPoolId?: string;
    GoogleClient?: string;
    Google_Secreat?: string;
    AppleClient?: string;
    AppleTeamId?: string;
    AppleKeyId?: string;
    ApplePrivateKey?: string;
    clusterId?: string;
    vpcId: string;
    redisSGId: string;
    dynamoKey: Key;

}
export class UserServiceStack extends cdk.Stack {
    public readonly ClientUserPool: cognito.UserPool;
    constructor(scope: Construct, id: string, props?: BaseStackProps) {
        super(scope, id, props);

        // new CfnAnalyzer(this, "IamAccessAnalyzer", {
        //     analyzerName: props?.Environment+"-account-access-analyzer",
        //     type: "ACCOUNT",
        // });
        const vpc = Vpc.fromLookup(this, 'ImportedVpc', {
            vpcId: props?.vpcId,
        });
        // const userLogActivityTableName = `${props?.Environment}-user-log-activity`;
        const userLogActivityTable = Table.fromTableArn(
            this,
            "ImporteduserLogActivityTable",
            `arn:aws:dynamodb:${props?.env?.region}:${props?.env?.account}:table/${props?.Environment}-user-log-activity`);

        console.log("userLogActivityTable", userLogActivityTable);

        const existingRedisSG = SecurityGroup.fromSecurityGroupId(this, "ImportedRedisSG",
            props?.redisSGId || "",
            { mutable: false, }
        );
        const secret = Secret.fromSecretNameV2(this, 'secret', `${props?.Environment}/fisll/secret`);
        const postConfirmationFunc = new lambda.NodejsFunction(this, "postConfirmation", {
            runtime: Runtime.NODEJS_20_X,
            entry: "src/cognito/postConfirmation.ts",
            memorySize: 256,
            timeout: cdk.Duration.minutes(10),
            functionName: this.node.id + "postConfirmation",
            handler: "handler",
            vpc,
            securityGroups: [existingRedisSG],
            environment: {
                // DB_CLUSTER_ENDPOINT: props?.clusterEndpoint!,
                ENVIROMENT: props?.Environment + "",
                USER_POOL: props?.userPoolId!,
                // AGORA_APP_ID: props?.agoraAppId + "",
                // AGORA_APP_CERT: props?.appcert + "",
                // AGORA_APP: props?.agoraApp + "",
                // AGORA_ORG: props?.agoraorg + "",
                APP_SECRET_NAME: secret.secretName,
            },
            bundling: {
                forceDockerBundling: false,
            },
        });
        secret.grantRead(postConfirmationFunc);
        const preSignUpFun = new lambda.NodejsFunction(this, "preSignUp", {
            runtime: Runtime.NODEJS_20_X,
            entry: "src/cognito/eventTrigger.ts",
            timeout: cdk.Duration.minutes(10),
            functionName: this.node.id + "preSignUp",
            handler: "handler",
            vpc,
            securityGroups: [existingRedisSG],
            environment: {
                ENVIROMENT: props?.Environment + "",
                // AGORA_APP_ID: props?.agoraAppId + "",
                // AGORA_APP_CERT: props?.appcert + "",
                // AGORA_APP: props?.agoraApp + "",
                // AGORA_ORG: props?.agoraorg + "",
                APP_SECRET_NAME: secret.secretName,
            },
            bundling: {
                forceDockerBundling: false,
            },
        });
        secret.grantRead(preSignUpFun);
        const createAuthChallengeFunc = new lambda.NodejsFunction(this, 'createAuthChallenge', {
            runtime: Runtime.NODEJS_20_X,
            timeout: cdk.Duration.minutes(5),
            entry: 'src/cognito/createAuthChallenge.ts',
            functionName: this.node.id + "createAuthChallenge",
            handler: 'handler',
            vpc,
            securityGroups: [existingRedisSG],
            environment: {
                ENVIROMENT: props?.Environment + '',
                USER_POOL: props?.userPoolId + '',
            },
        });
        const defineAuthChallengeFunc = new lambda.NodejsFunction(this, 'defineAuthChallenge', {
            runtime: Runtime.NODEJS_20_X,
            timeout: cdk.Duration.minutes(5),
            entry: 'src/cognito/defineAuthChallenge.ts',
            functionName: this.node.id + "defineAuthChallenge",
            handler: 'handler',
            vpc,
            securityGroups: [existingRedisSG],
            environment: {
                ENVIROMENT: props?.Environment + '',
                USER_POOL: props?.userPoolId + '',
            },
        });
        const verifyAuthChallengeFunc = new lambda.NodejsFunction(this, 'verifyAuthChallenge', {
            runtime: Runtime.NODEJS_20_X,
            timeout: cdk.Duration.minutes(5),
            entry: 'src/cognito/verifyAuthChallenge.ts',
            functionName: this.node.id + "verifyAuthChallenge",
            handler: 'handler',
            vpc,
            securityGroups: [existingRedisSG],
            environment: {
                ENVIROMENT: props?.Environment + '',
                USER_POOL: props?.userPoolId + '',
            },
        });

        const postSignInFun = new lambda.NodejsFunction(this, "postSignIn", {
            runtime: Runtime.NODEJS_20_X,
            entry: "src/cognito/postSignIn.ts",
            memorySize: 256,
            timeout: cdk.Duration.minutes(10),
            functionName: this.node.id + "postSignIn",
            handler: "handler",
            vpc,
            securityGroups: [existingRedisSG],
            environment: {
                ENVIROMENT: props?.Environment + "",
                // DB_CLUSTER_ENDPOINT: props?.clusterEndpoint || "",
                USER_POOL: props?.userPoolId + "",
                FISLL_ASSETS_BUCKET: `${props?.Environment}-fisll-assets`,
                APP_SECRET_NAME: secret.secretName,
                // USER_LOG_ACTIVITY_TABLE: userLogActivityTable.tableName,
                LOGIN_EVENT_QUEUE: "",
            },
            bundling: {
                forceDockerBundling: false,
            },
        });
        secret.grantRead(postSignInFun);

        const loginQueue = new sqs.Queue(this, 'LoginEventQueue', {
            visibilityTimeout: cdk.Duration.minutes(5),
        });

        // ENV variable Lambda ko do
        postSignInFun.addEnvironment(
            'LOGIN_EVENT_QUEUE',
            loginQueue.queueUrl
        );

        // Permission do Lambda ko
        loginQueue.grantSendMessages(postSignInFun);

        // userLogActivityTable.grantReadWriteData(postSignInFun);
        // props?.dynamoKey.grantEncryptDecrypt(postSignInFun);

        const loginEventWorker = new lambda.NodejsFunction(this, "LoginEventWorker", {
            runtime: Runtime.NODEJS_20_X,
            entry: "src/cognito/loginEventWorker.ts",
            memorySize: 256,
            timeout: cdk.Duration.minutes(5),
            functionName: this.node.id + "LoginEventWorker",
            handler: "handler",
            // vpc,
            // securityGroups: [existingRedisSG],
            environment: {
                ENVIRONMENT: props?.Environment ?? "",
                USER_LOG_ACTIVITY_TABLE: userLogActivityTable.tableName,
                APP_SECRET_NAME: secret.secretName,
            },
        });

        loginEventWorker.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props?.clusterId}`],
                effect: Effect.ALLOW,
            })
        )

        loginQueue.grantConsumeMessages(loginEventWorker);
        userLogActivityTable.grantReadWriteData(loginEventWorker);
        secret.grantRead(loginEventWorker);
        props?.dynamoKey.grantEncryptDecrypt(loginEventWorker);

        loginEventWorker.addEventSource(
            new SqsEventSource(loginQueue, {
                batchSize: 1,
                enabled: true,
            })
        );



        const userPool = new cognito.UserPool(
            this,
            props?.Environment + "-fisll-userpool",
            {
                userPoolName: props?.Environment + "-fisll-user-pool",
                selfSignUpEnabled: true,
                signInCaseSensitive: false,
                // advancedSecurityMode: "ENFORCED",
                enableSmsRole: true,
                signInAliases: {
                    email: true,
                },

                // email: cognito.UserPoolEmail.withSES({
                //   sesVerifiedDomain: "ciisystems.io",
                //   fromEmail: "info@ciisystems.io",
                //   sesRegion: `${props?.env?.region}`,
                //   replyTo: "info@ciisystems.io",
                // }),
                // Start MFA Configuration
                mfa: cognito.Mfa.OPTIONAL,
                mfaSecondFactor: {
                    sms: true,
                    otp: true,
                },
                // End MFA Configuration

                userVerification: {
                    smsMessage: "The verification code to your new account is {####}",
                    emailSubject: "Verification Code",
                    emailBody: `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Verification Code</title>
        </head>
        <body style="margin: 0;
                padding: 0;
                font-family: Arial, sans-serif;
                display: flex;
                height: 100vh;
                width: 100vw;
                align-items: center;
                justify-content: center;
                padding: 1.5rem;
                ">
            <div style="width: 100%;
                    max-width: 600px;
                    border-radius: 1rem;
                    box-shadow: 0 0 10px #6e6e6e;
                    overflow: hidden;">                
                <div style="text-align: center;">
                    <h1>Verification Code</h1>                    
                </div>
                <div style="padding: 1rem; text-align: center;">
                    <p>Welcome to our platform. To complete your verification, please use the verification code provided below.</p>                    
                    <div style="margin-top: 20px;display: flex; justify-content: center;">                                          
                        <div style="padding: 1rem;
                        border: 1px solid #ccc;
                        display: inline-block;
                        font-size: 1.5rem;
                        font-weight: bolder;">{####}</div>
                    </div>
              </div>
            </div>
        </body>        
        </html>`,
                },
                userInvitation: {
                    smsMessage:
                        "Your username is {username} and temporary password is {####}",
                    emailSubject: "Registration Confirmation",
                    emailBody: `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Registration Confirmation</title>
        </head>
        <body style="margin: 0;
                padding: 0;
                font-family: Arial, sans-serif;
                display: flex;
                height: 100vh;
                width: 100vw;
                align-items: center;
                justify-content: center;
                padding: 1.5rem;
                ">
            <div style="width: 100%;
                    max-width: 600px;
                    border-radius: 1rem;
                    box-shadow: 0 0 10px #6e6e6e;
                    overflow: hidden;">
                
                <div style="text-align: center;">
                    <h1>Registration Confirmation</h1>
                    <p>Your are successfully registered with FISLL Systems!</p>
                </div>
                <div style="padding: 1rem; text-align: center;">
                    <p>To complete your registration, Please use your username as {username} and your temporary password is mention below.
                    </p>
                    <div style="margin-top: 20px;display: flex; justify-content: center;">                                          
                        <div style="padding: 1rem;
                        border: 1px solid #ccc;
                        display: inline-block;
                        font-size: 1.5rem;
                        font-weight: bolder;">{####}</div>
                    </div>
                </div>
            </div>
        </body>        
        </html>`,
                },

                autoVerify: {
                    email: true,
                },
                standardAttributes: {
                    givenName: {
                        required: false,
                        mutable: true,
                    },
                    familyName: {
                        required: false,
                        mutable: true,
                    },
                },
                customAttributes: {
                    enable_mfa: new cognito.StringAttribute({ mutable: true }),
                },
                passwordPolicy: {
                    minLength: 14,
                    requireLowercase: true,
                    requireDigits: true,
                    requireUppercase: true,
                    requireSymbols: true,
                },
                accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
                removalPolicy: cdk.RemovalPolicy.RETAIN,
                lambdaTriggers: {
                    postConfirmation: postConfirmationFunc,
                    preSignUp: preSignUpFun,
                    postAuthentication: postSignInFun,
                    createAuthChallenge: createAuthChallengeFunc,
                    defineAuthChallenge: defineAuthChallengeFunc,
                    verifyAuthChallengeResponse: verifyAuthChallengeFunc,
                },
            }
        );

        createAuthChallengeFunc.addToRolePolicy(
            new PolicyStatement(
                {
                    actions: ["sns:publish", "ses:SendEmail", "cognito-idp:AdminUpdateUserAttributes"],
                    resources: ['*'],
                    effect: Effect.ALLOW
                }
            )
        )

        verifyAuthChallengeFunc.addToRolePolicy(
            new PolicyStatement(
                {
                    actions: ["cognito-idp:adminUpdateUserAttributes"],
                    resources: [`arn:aws:cognito-idp:${props?.env?.region}:${props?.env?.account}:userpool/${props?.userPoolId}`],
                    effect: Effect.ALLOW
                }
            )
        )


        preSignUpFun.addToRolePolicy(
            new PolicyStatement({
                actions: [
                    "cognito-idp:listUsers",
                    "cognito-idp:adminLinkProviderForUser",
                ],
                resources: [
                    `arn:aws:cognito-idp:${props?.env?.region}:${props?.env?.account}:userpool/${props?.userPoolId}`,
                ],
                effect: Effect.ALLOW,
            })
        );
        postSignInFun.addToRolePolicy(
            new PolicyStatement({
                actions: ["s3:headObject", "s3:PutObject", "s3:GetObject", "s3:ListBucket", "s3:ListObjectsV2"],
                resources: [
                    `arn:aws:s3:::${props?.Environment}-fisll-assets`,
                    `arn:aws:s3:::${props?.Environment}-fisll-assets/*`,
                ],
                effect: Effect.ALLOW,
            })
        );
        postSignInFun.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props?.clusterId}`],
                effect: Effect.ALLOW,
            })
        )
        postConfirmationFunc.addToRolePolicy(
            new PolicyStatement({
                actions: ["dsql:DbConnectAdmin", "dsql:GetCluster"],
                resources: [`arn:aws:dsql:${props?.env?.region}:${props?.env?.account}:cluster/${props?.clusterId}`],
                effect: Effect.ALLOW,
            })
        )
        postConfirmationFunc.addToRolePolicy(
            new PolicyStatement({
                actions: [
                    "cognito-idp:adminAddUserToGroup",
                ],
                resources: [
                    `arn:aws:cognito-idp:${props?.env?.region}:${props?.env?.account}:userpool/${props?.userPoolId}`,
                ],
                effect: Effect.ALLOW,
            })
        );

        new cognito.CfnUserPoolGroup(this, "super-admin", {
            groupName: "admin",
            userPoolId: userPool.userPoolId,
        });
        new cognito.CfnUserPoolGroup(
            this,
            "tenant-admin",
            {
                groupName: "tenantAdmin",
                userPoolId: userPool.userPoolId,
            }
        );
        console.info("Only for staging environment 000");

        if (props?.Environment === "staging" || props?.Environment === "devnew") {
            // only for staging environment
            console.info("Only for staging environment 111");
            new cognito.CfnUserPoolGroup(this, "user", {
                groupName: "user",
                userPoolId: userPool.userPoolId,
            });
        }
        console.info("Only for staging environment 222");
        // Add Google as an OIDC provider
        userPool.addDomain('UserPoolDomain', {
            cognitoDomain: {
                domainPrefix: `${props?.Environment}-fisll`,
            },
        });


        new cognito.UserPoolIdentityProviderGoogle(this, 'GoogleIdP', {
            userPool,
            clientId: props?.GoogleClient || '',
            clientSecret: props?.Google_Secreat || '',
            scopes: ['profile', 'email', 'openid'],
            attributeMapping: {
                email: cognito.ProviderAttribute.GOOGLE_EMAIL,
                givenName: cognito.ProviderAttribute.GOOGLE_GIVEN_NAME,
                familyName: cognito.ProviderAttribute.GOOGLE_FAMILY_NAME,
                profilePicture: cognito.ProviderAttribute.GOOGLE_PICTURE,
            }
        });
        console.info("Only for staging environment 333");
        new cognito.UserPoolIdentityProviderApple(this, 'AppleIdP', {
            userPool,
            clientId: props?.AppleClient || '',
            teamId: props?.AppleTeamId || '',
            keyId: props?.AppleKeyId || '',
            privateKey: props?.ApplePrivateKey || '',
            scopes: ['email', 'name'],
            attributeMapping: {
                email: cognito.ProviderAttribute.APPLE_EMAIL,
                givenName: cognito.ProviderAttribute.APPLE_FIRST_NAME,
                familyName: cognito.ProviderAttribute.APPLE_LAST_NAME,
            }
        });

        new cognito.UserPoolClient(
            this,
            `${props?.Environment}-fisll-pool-client`,
            {
                userPool,
                accessTokenValidity: cdk.Duration.days(1),
                authFlows: {
                    userPassword: false,
                    userSrp: true,
                    custom: true,
                },
                oAuth: {
                    flows: {
                        authorizationCodeGrant: true,  // Required for SSO
                        implicitCodeGrant: false,      // Not recommended for production
                        clientCredentials: false       // Typically false for web apps
                    },
                    scopes: [
                        cognito.OAuthScope.OPENID,
                        cognito.OAuthScope.EMAIL,
                        cognito.OAuthScope.PROFILE,
                        // Add any custom scopes you need
                    ],
                    callbackUrls: [
                        'fisll://',
                        'fisll://callback',
                        `https://${props?.Environment}-fisll.auth.${props?.env?.region}.amazoncognito.com/oauth2/idpresponse`,
                        'http://localhost:3000',
                        'http://localhost:3000/callback',
                        'https://fisll.saasified.me',
                        'https://fisll.saasified.me/callback'
                    ],
                    logoutUrls: [
                        'fisll://signout',
                        'http://localhost:3000',
                        'https://fisll.saasified.me'
                    ]
                },
                supportedIdentityProviders: [
                    cognito.UserPoolClientIdentityProvider.COGNITO,
                    cognito.UserPoolClientIdentityProvider.GOOGLE,
                    cognito.UserPoolClientIdentityProvider.APPLE,
                ],
            }
        );
        this.ClientUserPool = userPool;
    }
}
