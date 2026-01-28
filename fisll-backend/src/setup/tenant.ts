import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { TenantRequest } from "../models/tenants";
import { createTenant, deleteTenant, getTenants, recoverTenant, updateTenant } from "./createTenant";
type AppSyncEvent = {
  request: {
    headers: {
      authorization: string;
    };
  };
  info: {
    fieldName: string;
  };
  arguments: {
    tenantId: string;
    is_deleted?: boolean;
    tenantReq:TenantRequest
    page?: number;
    pageSize?: number;
    search?: string;
  };
  source: string;
  identity: CognitoIdentity
};

exports.handler = async (event: AppSyncEvent) => {
  console.info("eventeventevent ==> ", JSON.stringify(event));  

  const sequelize = await getSequelize();
  initDb(sequelize);

  switch (event.info.fieldName) {
    case "getTenants":
      return await getTenants(event.arguments.page, event.arguments.pageSize, event.arguments.is_deleted, event.arguments.search, event.identity.username);
    case "createTenant":
      return await createTenant(event.arguments.tenantReq, event.identity.username);
    case "updateTenant":
      return await updateTenant(event.arguments.tenantReq, event.identity.username);
    case "deleteTenant":  
      return await deleteTenant(event.arguments.tenantId, event.identity.username);
    case "recoverTenant":
      return await recoverTenant(event.arguments.tenantId, event.identity.username);    
    default:
      return event.info.fieldName;
  }
}
