import { Stack, StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import { LayerVersion, Runtime, Code } from "aws-cdk-lib/aws-lambda";
import { StringParameter } from "aws-cdk-lib/aws-ssm";


interface SharedLayerStackProps extends StackProps {
    environment: string;
}

export class SharedPackageLayerStack extends Stack {
    public readonly layer: LayerVersion;

    constructor(scope: Construct, id: string, props: SharedLayerStackProps) {
        super(scope, id, props);

        this.layer = new LayerVersion(this, "SharedPackageLayer", {
            layerVersionName: `${props.environment}-shared-package`,
            compatibleRuntimes: [Runtime.NODEJS_20_X],
            description: "Shared Node.js dependencies",
            code: Code.fromAsset("layers/shared-nodejs", {
                bundling: {
                    image: Runtime.NODEJS_20_X.bundlingImage,
                    command: [
                        "bash",
                        "-c",
                        [
                            "cd /asset-input/nodejs",
                            "npm ci --omit=dev --cache /tmp/npm-cache",
                            "npm rebuild sharp",
                            "mkdir -p /asset-output/nodejs",
                            "cp -r node_modules package.json /asset-output/nodejs"
                        ].join(" && ")
                    ]
                }
            })
        });

        new StringParameter(this, "SharedPackageLayerArnParam", {
            parameterName: `/layers/shared-nodejs/${props.environment}`,
            stringValue: this.layer.layerVersionArn,
        });
    }
}
