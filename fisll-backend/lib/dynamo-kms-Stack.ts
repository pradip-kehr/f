// kms-stack.ts
import { Stack, StackProps, RemovalPolicy } from 'aws-cdk-lib';
import { AccountRootPrincipal, Effect, PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Key, Alias } from 'aws-cdk-lib/aws-kms';
import { Construct } from 'constructs';

export class DynamoKmsStack extends Stack {
  public readonly dynamoKey: Key;

  constructor(scope: Construct, id: string, props: StackProps & { envName: string }) {
    super(scope, id, props);

    this.dynamoKey = new Key(this, 'DynamoSharedKey', {
      enableKeyRotation: true,
      description: `Shared DynamoDB KMS key for ${props.envName}`,
      removalPolicy: RemovalPolicy.RETAIN,
    });

    new Alias(this, 'DynamoSharedKeyAlias', {
      aliasName: `alias/${props.envName}-dynamodb-shared-key`,
      targetKey: this.dynamoKey,
    });
  }
}

export class S3KmsStack extends Stack {
    public readonly S3_KMS_KEY: Key;

    constructor(scope: Construct, id: string, props: StackProps & { envName: string }) {
      super(scope, id, props);

      this.S3_KMS_KEY = new Key(this, 'S3SharedKey', {
        enableKeyRotation: true,
        description: `Shared S3 KMS key for ${props.envName}`,
        removalPolicy: RemovalPolicy.RETAIN,
      });

      new Alias(this, 'S3SharedKeyAlias', {
        aliasName: `alias/${props.envName}-s3-shared-key`,
        targetKey: this.S3_KMS_KEY,
      });  
      this.S3_KMS_KEY.addToResourcePolicy(
        new PolicyStatement({
          effect: Effect.ALLOW,
          principals: [new AccountRootPrincipal()],
          actions: [
            'kms:Encrypt',
            'kms:Decrypt',
            'kms:ReEncrypt*',
            'kms:GenerateDataKey*',
            'kms:DescribeKey'
          ],
          resources: ['*'],
        })
      );    
    }
}
