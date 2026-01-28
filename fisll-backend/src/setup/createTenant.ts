import { v4 as uuidv4 } from 'uuid';
import { isValidEmail, isValidPhoneNumber } from "../helper";
import { Op, Sequelize } from "sequelize";
// import { Roles, Tenant as TenantModel } from "../../models";
import { Roles } from "../../db/models/Role";
import { Tenant as TenantModel } from "../../db/models/Tenant";
import { TenantRequest } from "../models/tenants";
import { addCustomLog } from '../helper/addCustomeLog';

// const { CognitoIdentityServiceProvider } = require('aws-sdk');
// const cognito = new CognitoIdentityServiceProvider();
import { CognitoIdentityProviderClient, AdminCreateUserCommand, AdminAddUserToGroupCommand, AdminUpdateUserAttributesCommand, AdminDisableUserCommand, AdminEnableUserCommand, DeliveryMediumType } from "@aws-sdk/client-cognito-identity-provider";
const cognito = new CognitoIdentityProviderClient({});
export async function getTenants(page: number = 1, pageSize: number = 10, is_deleted: boolean = false, search?: string, username?: string) {
    try {
        const where: any = {
            status: is_deleted ? "deleted" : "active",
        };
        if (search?.trim()) {
            where[Op.or] = [
                { name: { [Op.like]: `%${search}%` } },
                { address: { [Op.like]: `%${search}%` } },
                { email: { [Op.like]: `%${search}%` } },
                { phone: { [Op.like]: `%${search}%` } },
            ];
        }
        const getAlluser = await TenantModel.findAndCountAll(
            {
                include: [
                    {
                        model: Roles,
                        required: false,
                        attributes: ['role_name']
                    },
                ],
                attributes: {
                    include: [
                        [Sequelize.col('Role.role_name'), 'group']
                    ],
                    exclude: ['Role'] // This will exclude the nested Role object
                },
                where,
                limit: pageSize,
                offset: (page - 1) * pageSize,
            }
        );
        console.info("User fetching successfully", getAlluser.rows.map((user) => user.toJSON()));
        console.info("this is the tenant response", {
            page: page,
            pageSize: pageSize,
            data: getAlluser.rows.map((user) => user.toJSON()),
            total: getAlluser.count,
        })
        return {
            data: getAlluser.rows.map((user) => user.toJSON()),
            page,
            pageSize,
            total: getAlluser.count,
            success: true,
            message: `${is_deleted ? 'Deleted ' : ''}tenant fetch successfully`
        }
    } catch (error) {
        console.error("Select Error", error);
        const customLogData = {
            service_type: "getTenants",
            type: "get_tenants_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            data: [],
            page,
            pageSize,
            total: 0,
            success: false,
            message: "Failed to fetch tenant data"
        }
    }
}

export async function createTenant(tenantReq: TenantRequest, username?: string) {
    try {
        console.log("tenantReq", tenantReq)
        console.log("username usersssssssss", username)
        if (!isValidEmail(tenantReq.email)) {
            return { success: false, message: "Invalid email format" };
        }
        if (tenantReq.phone && tenantReq.phone.length > 0 && !isValidPhoneNumber(tenantReq.phone)) {
            return { success: false, message: "Invalid phone number format" };
        }
        let uuid = uuidv4();
        let newUser: any = "";
        const user = {
            UserPoolId: process.env.USER_POOL,
            Username: tenantReq.email as string,
            // TemporaryPassword: userRequest.password,
            DesiredDeliveryMediums: ["EMAIL"] as DeliveryMediumType[],
            UserAttributes: [
                {
                    Name: "email",
                    Value: tenantReq.email as string,
                },
                {
                    Name: "email_verified",
                    Value: "true",
                },
                {
                    Name: 'family_name',
                    Value: uuid
                },
                {
                    Name: "name",
                    Value: tenantReq.name as string,
                },
            ],
        };
        newUser = await cognito.send(new AdminCreateUserCommand(user));
        let group = {
            UserPoolId: process.env.USER_POOL,
            Username: newUser.User.Username,
            GroupName: "tenantAdmin"
        }
        await cognito.send(new AdminAddUserToGroupCommand(group));

        const tenantUser = await TenantModel.create({
            id: uuid,
            name: tenantReq.name,
            email: tenantReq.email,
            address: tenantReq.address,
            phone: tenantReq.phone,
            username: newUser.User.Username,
            group: '146ae120-ef35-4f13-9f0d-a8cffcaf41c5', // Default group for tenant
            status: 'active',
            enable_mfa: false,
        })

        // const CreateResponse = await db.insert(tenant).values({            
        // }).returning({ tenantId: tenant.id })  


        return { success: true, message: "Tenant created successfully" }
    } catch (error: any) {
        console.error("Create New Tenant Issue in DB", error);
        const customLogData = {
            service_type: "createTenant",
            type: "create_tenant_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        if (error?.code === 'UsernameExistsException') {
            return { success: false, message: "Tenant already exists" }
        }
        return { success: false, message: "Tenant creating issue" }
    }
}
export async function updateTenant(tenantReq: TenantRequest, username?: string) {

    console.log("tenantReq", tenantReq)
    console.log("username usersssssssss", username)
    if (tenantReq.phone && tenantReq.phone.length > 0 && !isValidPhoneNumber(tenantReq.phone)) {
        return { success: false, message: "Invalid phone number format" };
    }
    try {
        if (!tenantReq?.id) return { success: false, message: "TenantId is Required" }
        let user = {
            UserPoolId: process.env.USER_POOL,
            Username: tenantReq.username as string,
            UserAttributes: [
                {
                    Name: "name",
                    Value: tenantReq.name as string,
                },
            ],
        };
        await cognito.send(new AdminUpdateUserAttributesCommand(user));

        const { id, group, email, ...updateFields } = tenantReq; // Exclude id from update fields
        const UpdateResponse = await TenantModel.update(updateFields, { where: { id: tenantReq.id } });
        return { success: true, message: "Tenant data updated successfully" }
    } catch (error) {
        console.error("Update New Tenant Issue in DB", error);
        const customLogData = {
            service_type: "updateTenant",
            type: "update_tenant_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Tenant Data not Update" }
    }
}

export async function deleteTenant(tenantId: string, username?: string) {
    try {
        if (!tenantId) return { success: false, message: "TenantId is Required" }
        const tenantData = await TenantModel.findOne({ where: { id: tenantId } });
        if (tenantData) {
            const deleteResponse = await TenantModel.update({
                status: 'deleted',
                deleted_at: new Date()
            }, { where: { id: tenantId } });
            console.info("DeleteResponse ", deleteResponse);
        }
        const DisableUser = await cognito.send(new AdminDisableUserCommand({
            UserPoolId: process.env.USER_POOL,
            Username: tenantData?.username
        }));
        console.info("DisableUser ", DisableUser);
        return { success: true, message: "Tenant Deleted successfully" }
    } catch (error) {
        console.error("Delete New Tenant Issue in DB", error);
        const customLogData = {
            service_type: "deleteTenant",
            type: "delete_tenant_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Tenant Not Delete" }
    }
}
export async function recoverTenant(tenantId: string, username?: string) {
    try {
        if (!tenantId) return { success: false, message: "TenantId is Required" }
        const tenantData = await TenantModel.findOne({ where: { id: tenantId } });
        if (tenantData) {
            const deleteResponse = await TenantModel.update({
                status: 'active',
                deleted_at: null
            }, { where: { id: tenantId } });
        }
        const EnableUser = await cognito.send(new AdminEnableUserCommand({
            UserPoolId: process.env.USER_POOL,
            Username: tenantData?.username
        }));
        return { success: true, message: "Tenant Recovered successfully" }
    } catch (error) {
        console.error("Delete New Tenant Issue in DB", error);
        const customLogData = {
            service_type: "recoverTenant",
            type: "recover_tenant_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: true, message: "Tenant Not Recovered" }
    }
}
