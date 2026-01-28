import { cleanString } from "../helper/index";
import { CognitoIdentityProviderClient, CreateGroupCommand } from "@aws-sdk/client-cognito-identity-provider";
// import { Roles, Permission, PermissionModules, Users } from "../../models";
import { Roles } from "../../db/models/Role";
import { Permission } from "../../db/models/Permission";
import { PermissionModules } from "../../db/models/PermissionModules";
import { Users } from "../../db/models/Users";
import { RolesRequest, ROLES } from "../models/roles";
import { Sequelize } from "sequelize";
import { STATUS } from "../comman/constance";
import { addCustomLog } from "../helper/addCustomeLog";

export async function getRoles(username: string, _is_deleted?: boolean, _search?: string) {
    try {

        const rolesData = await Roles.findAll({
            include: [
                {
                    model: Permission,
                    attributes: [
                        "id",
                        "module_id",
                        "role_id",
                        "can_view",
                        "can_create",
                        "can_update",
                        "can_delete",
                    ],
                },
                {
                    model: Users,
                    as: 'users',
                    attributes: [], // Don't return user data, just count
                    required: false, // Use LEFT JOIN
                },
            ],
            attributes: {
                include: [
                    [Sequelize.fn('COUNT', Sequelize.col('users.id')), 'userCount']
                ]
            },
            where: {
                status: "active",
            },
            group: ['Roles.id', 'Permissions.id'],
            order: [["createdAt", "ASC"]],
        });
        return {
            data: rolesData.map((role) => role.toJSON()),
            success: true,
            message: "Roles fetch successfully",
        };
    } catch (error) {
        console.error("Select Error", error);
        const customLogData = {
            service_type: "fetchRoles",
            type: "roles_fetched",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            data: [],
            success: false,
            message: "Failed to fetch roles data",
        };
    }
}

export async function createRole(roleReq: RolesRequest, username: string) {
    try {
        const roleExist = await Roles.findOne({ where: { role_name: await cleanString(roleReq.display_name) } });
        if (roleExist) {
            return { success: false, message: "Role already exists" };
        }
        const CreateResponse = await Roles.create({
            role_name: await cleanString(roleReq.display_name),
            display_name: roleReq.display_name,
            description: roleReq.description,
            status: "active",
        });
        const permissionData = roleReq.Permissions.map((permission) => {
            return {
                module_id: permission.module_id,
                role_id: CreateResponse.id,
                can_view: permission.can_view,
                can_create: permission.can_create,
                can_update: permission.can_update,
                can_delete: permission.can_delete,
            };
        });
        await Permission.bulkCreate(permissionData);
        if (CreateResponse) {
            const cognito = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION });
            let param: any = {
                UserPoolId: process.env.USER_POOL,
                GroupName: CreateResponse.role_name,
                Description: roleReq.description,
            };
            await cognito.send(new CreateGroupCommand(param));
            return { success: true, message: "Role created successfully" };
        }
        return { success: false, message: "Role not created" };
    } catch (error: any) {
        console.error("Create New Role Issue in DB", roleReq, error);
        const customLogData = {
            service_type: "createRole",
            type: "role_created",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        if (error?.code === "GroupExistsException") {
            return { success: false, message: "Role already exists" };
        }
        return { success: false, message: "Role creating issue" };
    }
}
export async function updateRole(roleReq: RolesRequest, username: string) {
    try {
        await Roles.update(
            {
                display_name: roleReq.display_name,
                description: roleReq.description,
                status: roleReq.status,
                updatedAt: new Date(),
            },
            {
                where: {
                    id: roleReq.id,
                },
            }
        );

        await Promise.all(
            roleReq.Permissions.map(async (permission) => {
                if (!!permission?.id) {
                    await Permission.update(
                        {
                            can_view: permission.can_view,
                            can_create: permission.can_create,
                            can_update: permission.can_update,
                            can_delete: permission.can_delete,
                            updatedAt: new Date(),
                        },
                        {
                            where: {
                                id: permission?.id,
                            },
                        }
                    );
                } else {
                    await Permission.create({
                        module_id: permission.module_id,
                        role_id: permission.role_id,
                        can_view: permission.can_view,
                        can_create: permission.can_create,
                        can_update: permission.can_update,
                        can_delete: permission.can_delete,
                    });
                }
            })
        );
        return { success: true, message: "Role data updated successfully" };
    } catch (error) {
        console.error("Update New Role Issue in DB", error);
        const customLogData = {
            service_type: "updateRole",
            type: "role_updated",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Role Data not Update" };
    }
}
export async function deleteRole(roleId: string, username: string) {
    try {
        const deleteResponse = await Roles.update(
            {
                status: "deleted",
                deletedAt: new Date(),
            },
            {
                where: {
                    id: roleId,
                },
            }
        );
        return { success: true, message: "Role Deleted successfully" };
    } catch (error) {
        console.error("Delete New Role Issue in DB", error);
        const customLogData = {
            service_type: "deleteRole",
            type: "role_deleted",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Role Not Delete" };
    }
}
export async function recoverRole(roleId: string, username: string) {
    try {
        const deleteResponse = await Roles.update(
            {
                status: "active",
                deletedAt: null,
            },
            {
                where: {
                    id: roleId,
                },
            }
        );
        return { success: true, message: "Role Recovered successfully" };
    } catch (error) {
        console.error("Delete New Role Issue in DB", error);
        const customLogData = {
            service_type: "recoverRole",
            type: "role_recovered",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Role Not Recovered" };
    }
}

export async function getRoleModulesList(username: string) {
    try {
        const roleModulesList = await PermissionModules.findAll({
            attributes: [
                "id",
                "slug",
                "label",
                "path",
                "parent",
                "dynamic_path",
                "status",
                "order"
            ],
            where: {
                status: "active",
            },
            // order:[['order','ASC']]
        });
        return roleModulesList.map((roleModule) => roleModule.toJSON());
    } catch (error) {
        console.error("Delete New Role Issue in DB", error);
        const customLogData = {
            service_type: "getRoleModulesList",
            type: "role_modules_list",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return [];
    }
}

export const getInstructorData = async (username: string) => {
    try {
        const users = await Users.findAll({
            where: {
                status: STATUS.active.value,
            },
            include: [
                {
                    model: Roles,
                    as: 'role',
                    where: {
                        role_name: ROLES.INSTRUCTOR,
                        status: STATUS.active.value,
                    },
                    attributes: ['id', 'role_name', 'display_name'],
                    required: true,
                },
            ],
        });

        return {
            success: true,
            message: "Instructors fetched successfully",
            data: users.map(user => user.toJSON()),
        };
    }
    catch (error) {
        console.error("getInstructorData Error", error);
        const customLogData = {
            service_type: "getInstructorData",
            type: "instructor_data",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to fetch instructors",
            data: []
        };
    }
}
