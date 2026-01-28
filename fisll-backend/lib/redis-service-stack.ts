import {
    Stack,
    CfnOutput,
} from 'aws-cdk-lib';
import {
    Vpc,
    SubnetType,
    SecurityGroup,
    // InterfaceVpcEndpointAwsService,
    // GatewayVpcEndpointAwsService,
    IVpc,
    ISecurityGroup,
} from 'aws-cdk-lib/aws-ec2';
import {
    CfnSubnetGroup,
    CfnReplicationGroup,
} from 'aws-cdk-lib/aws-elasticache';
import { Construct } from 'constructs';
import { StackProps } from 'aws-cdk-lib';

export interface ServiceStackProps extends StackProps {
    Environment: string;
    vpcId: string;
    redisSGId: string;
}
export class RedisStackService extends Stack {
    public readonly vpc: IVpc;
    public readonly redisSecurityGroup: ISecurityGroup;
    public readonly redisHost: string;
    public readonly redisPort: string;

    constructor(scope: Construct, id: string, props?: ServiceStackProps) {
        super(scope, id, props);
        // NOTE: enable in devnew environment
        // // Create VPC 
        // const vpc = new Vpc(this, 'AppVpc', {
        //     maxAzs: 2,
        //     natGateways: 1,
        // });
        // // Create Redis Security Group
        // const redisSG = new SecurityGroup(this, 'RedisSG', {
        //     vpc,
        //     allowAllOutbound: true,
        // });
        // END:

        // NOTE: in other environments expect devnew
        const vpc = Vpc.fromLookup(this, "ImportedVpc", {
            vpcId: props?.vpcId || "",
        });
        const redisSG = SecurityGroup.fromSecurityGroupId(
            this,
            "ImportedRedisSG",
            props?.redisSGId || "",
            {
                mutable: false,
            }
        );
        // END:
        //
        // Subnet Group for Redis
        const subnetGroup = new CfnSubnetGroup(this, 'RedisSubnetGroup', {
            cacheSubnetGroupName: `${props?.Environment}-redis-cache-subnet-group`,
            description: 'Subnet group for Redis',
            subnetIds: vpc.selectSubnets({ subnetType: SubnetType.PRIVATE_WITH_EGRESS }).subnetIds,
            // subnetIds: vpc.selectSubnets({ subnetType: SubnetType.PRIVATE_ISOLATED }).subnetIds,
        });

        // Redis Replication Group
        const replicationGroup = new CfnReplicationGroup(this, 'RedisCluster', {
            replicationGroupId: `${props?.Environment}-redis-cache-cluster`,
            replicationGroupDescription: 'Redis Cluster for Lambda',
            engine: 'redis',
            cacheNodeType: 'cache.t3.micro',
            numNodeGroups: 1,
            replicasPerNodeGroup: 0,
            automaticFailoverEnabled: false,
            cacheSubnetGroupName: subnetGroup.cacheSubnetGroupName!,
            // securityGroupIds: [redisSG.securityGroupId],
            securityGroupIds: [redisSG.securityGroupId],
            // NOTE: add the tls: {}, when you create the redis object
            atRestEncryptionEnabled: true,
            transitEncryptionEnabled: true,
            transitEncryptionMode: 'required',
        });
        replicationGroup.addDependency(subnetGroup);

        // NOTE: enable in devnew environment
        // vpc.addInterfaceEndpoint('LogsEndpoint', {
        //     service: InterfaceVpcEndpointAwsService.CLOUDWATCH_LOGS,
        // });
        // vpc.addInterfaceEndpoint('secretsmanagerEndpoint', {
        //     service: InterfaceVpcEndpointAwsService.SECRETS_MANAGER,
        // });
        // vpc.addInterfaceEndpoint('LambdaEndpoint', {
        //     service: InterfaceVpcEndpointAwsService.LAMBDA,
        // });
        // vpc.addGatewayEndpoint('S3Endpoint', {
        //     service: GatewayVpcEndpointAwsService.S3,
        // });
        // END
        //
        this.vpc = vpc;
        // this.redisSecurityGroup = redisSG;
        this.redisSecurityGroup = redisSG;
        this.redisHost = replicationGroup.attrPrimaryEndPointAddress;
        this.redisPort = "6379";
        // Output values for use in Lambda stack
        new CfnOutput(this, 'VpcId', { value: vpc.vpcId });
        // new CfnOutput(this, 'SecurityGroupId', { value: redisSG.securityGroupId });
        new CfnOutput(this, 'SecurityGroupId', { value: redisSG.securityGroupId });
        new CfnOutput(this, 'RedisHost', {
            value: replicationGroup.attrPrimaryEndPointAddress,
        });
        new CfnOutput(this, 'RedisPort', {
            value: replicationGroup.attrPrimaryEndPointPort,
        });
    }
}
