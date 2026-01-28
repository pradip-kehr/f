#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { FisllStack, FisllStackQA, FisllStackNewDev, FisllStackStaging } from "../lib/fisll-stack";

const app = new cdk.App();
const region = "us-east-1";
const account = "866554836349";

const saasWebsite = new FisllStack(app, "fisllStack", {
    env: { account: account, region: region },
});
cdk.Tags.of(saasWebsite).add("environment", "dev");

const saasWebsiteQA = new FisllStackQA(app, "fisllStackQA", {
    env: { account: account, region: region },
});
cdk.Tags.of(saasWebsiteQA).add("environment", "qa");

const saasWebsiteNewDev = new FisllStackNewDev(app, "fisllStackNewDev", {
    env: { account: account, region: region },
});
cdk.Tags.of(saasWebsiteNewDev).add("environment", "newDev");

const saasWebsiteStaging = new FisllStackStaging(app, "fisllStackStaging", {
    env: { account: account, region: region },
});
cdk.Tags.of(saasWebsiteStaging).add("environment", "staging");

app.synth();
