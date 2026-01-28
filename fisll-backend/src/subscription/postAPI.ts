// import * as AWS from 'aws-sdk';
import { Post } from '../models/post';
import { getQueryResultAll } from '../helper/service';
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { PutCommand, ScanCommand, GetCommand } from "@aws-sdk/lib-dynamodb";

const tableName = process.env.POST_TABLE;
// const docClient = new AWS.DynamoDB.DocumentClient();

export async function addPost(request:Post) {
    console.info("requestrequestrequest",request);    
    const post = {
    pk: `post_${Date.now()}`,
    sk: `post_${Date.now()}`,
    title: request.title,
    content: request.content,    
    createdAt: new Date().toISOString(),
  };

  const params = {
    TableName: `${tableName}`,
    Item: post,
  };

  await ddbDocClient.send(new PutCommand(params));
  return post;
}

export async function getPosts() {
  const params:any = {
    TableName: tableName,
  };
  const data:any = await ddbDocClient.send(new ScanCommand(params));
  console.info("paramsparamsparams ==>", data);
 return data.Items
}

export async function getPost(id: string) {
  const params = {
    TableName: `${tableName}`,
    Key: { pk:id },
  };
  const getItems = await ddbDocClient.send(new GetCommand(params));
    console.info("getPostgetPostgetPost ===>>", getItems);

}
