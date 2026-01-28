import { Construct } from 'constructs';
import { CfnOutput, Stack, StackProps } from "aws-cdk-lib";
import path from 'path';
import { Runtime } from 'aws-cdk-lib/aws-lambda';
import { Duration } from 'aws-cdk-lib';
import { AuthorizationType, GraphqlApi, IGraphqlApi, SchemaFile } from 'aws-cdk-lib/aws-appsync';
import { UserPool } from 'aws-cdk-lib/aws-cognito';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';

export interface ServiceProps extends StackProps {
    Environment: string;
    userPool: string
}
export class AppSyncServiceStack extends Stack {
    public readonly mobileApi: IGraphqlApi;
    public readonly adminApi: IGraphqlApi;
    constructor(scope: Construct, id: string, props: ServiceProps) {
        super(scope, id, props);
        // Creates the AppSync API
        const userPool = UserPool.fromUserPoolId(this, id, props.userPool);
        const AuthFunction = new NodejsFunction(this, "AuthFunction", {
            runtime: Runtime.NODEJS_20_X,
            timeout: Duration.minutes(10),
            entry: "src/public-custom-auth/index.ts",
            functionName: this.node.id + "-authFunction",
            handler: "handler",
            environment: {
                USER_POOL: props.userPool,
            }
        });

        const mobileApi = new GraphqlApi(this, props.Environment + 'appsync-service', {
            name: props?.Environment + '-appsync-service',
            schema: SchemaFile.fromAsset(path.join(__dirname, 'mobile_schema.graphql')),
            authorizationConfig: {
                additionalAuthorizationModes: [
                    {
                        authorizationType: AuthorizationType.IAM
                    },
                    {
                        authorizationType: AuthorizationType.LAMBDA,
                        lambdaAuthorizerConfig: {
                            handler: AuthFunction,
                        },
                    }

                ],
                defaultAuthorization: {
                    authorizationType: AuthorizationType.USER_POOL,
                    userPoolConfig: {
                        userPool: userPool
                    }
                },
            },
            xrayEnabled: true,
        });
        const adminApi = new GraphqlApi(this, props.Environment + '-admin-appsync-service', {
            name: props?.Environment + '-admin-appsync-service',
            schema: SchemaFile.fromAsset(path.join(__dirname, 'admin_schema.graphql')),
            authorizationConfig: {
                additionalAuthorizationModes: [
                    {
                        authorizationType: AuthorizationType.IAM
                    },
                    {
                        authorizationType: AuthorizationType.LAMBDA,
                        lambdaAuthorizerConfig: {
                            handler: AuthFunction,
                        },
                    }

                ],
                defaultAuthorization: {
                    authorizationType: AuthorizationType.USER_POOL,
                    userPoolConfig: {
                        userPool: userPool
                    }
                },
            },
            xrayEnabled: true,
        });
        this.mobileApi = mobileApi;
        this.adminApi = adminApi;
        // Prints out the AppSync GraphQL endpoint to the terminal
        new CfnOutput(this, "GraphQLAPIURL", {
            value: mobileApi.graphqlUrl
        });
        new CfnOutput(this, "admin-GraphQLAPIURL", {
            value: adminApi.graphqlUrl
        });
    }

}



