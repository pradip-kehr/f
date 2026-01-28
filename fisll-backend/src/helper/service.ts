import { CognitoIdentityProviderClient, ListUsersCommand } from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";

const cognito = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION });
export const groupByUnixTimestamp = (data: any) => {
  const reduceData = data.reduce((acc: any, item: any) => {
    const timestamp = Math.floor(item.time / 86400) * 86400;

    if (!acc[timestamp]) {
      acc[timestamp] = { total_spend_time: 0 };
    }
    acc[timestamp].total_spend_time += Number(item.spend_time);

    return acc;
  }, {});

  const finalData = Object.keys(reduceData)?.map((key: any) => {
    return {
      time: key,
      total_spend_time: reduceData?.[key]?.total_spend_time,
    };
  });
  return finalData;
};

export const getQueryResultAll = async (params: any) => {
  const client = new DynamoDBClient({ region: process.env.AWS_REGION });
  const docClient = DynamoDBDocumentClient.from(client);
  const queryResults: any = [];
  let items;
  do {
    items = await docClient.send(new QueryCommand(params));
    items.Items?.forEach((item: any) => queryResults.push(item));
    params.ExclusiveStartKey = items.LastEvaluatedKey;
  } while (typeof items.LastEvaluatedKey !== "undefined");

  return queryResults;
};

export const getUserListFromCognito = async (params: any) => {
  let itemscount: any = [];
  let PaginationToken: any = null;
  do {
    const userList = await cognito.send(new ListUsersCommand(params));
    itemscount = itemscount.concat(userList.Users || []);
    PaginationToken = userList.PaginationToken || null;
    if (userList.PaginationToken !== undefined) {
      params.PaginationToken = userList.PaginationToken;
    }
  } while (PaginationToken !== null);
  return itemscount;
};

export function calculateDisplayOrder(
  prevOrder: number | null,
  nextOrder: number | null
): number {
  if (!prevOrder && !nextOrder) return 100;
  if (!prevOrder && nextOrder) return nextOrder / 2;
  if (prevOrder && !nextOrder) return prevOrder + 100;
  return (prevOrder! + nextOrder!) / 2;
}
