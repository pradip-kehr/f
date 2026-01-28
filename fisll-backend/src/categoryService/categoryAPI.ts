import { col, fn, Op, where } from "sequelize";
// import { Category } from "../../models";
// import { Users } from "../../models";
import { Category } from "../../db/models/Category";
import { Users } from "../../db/models/Users";
import { createCategoryRequest, updateCategoryRequest } from "./type";
import { addCustomLog } from "../helper/addCustomeLog";

export async function createCategory(createCategoryReq: createCategoryRequest, username: string) {
    try {
        const userData = await Users.findOne({ where: { username } });
        const getUser = userData?.toJSON()
        if (!getUser) {
            return {
                success: false,
                message: "User not found"
            }
        }
        const checkCategory = await Category.findOne(
            {
                where: where(fn('LOWER', col('title')), createCategoryReq.title.toLowerCase())
            });
        if (checkCategory) {
            return {
                success: false,
                message: "Category already exists"
            }
        }
        const category = await Category.create({
            title: createCategoryReq.title,
            description: createCategoryReq.description,
            status: createCategoryReq.status,
            created_by: getUser.id,
        });
        console.info("create category -->", category);
        return {
            success: true,
            message: "Category created successfully",
            data: category.get({ plain: true }),
        };
    } catch (error) {
        console.error("Error creating category:", error);
        const customLogData = {
            service_type: "createCategory",
            type: "create_category_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to create category",
        };
    }

}
export async function updateCategory(updateCategoryReq: updateCategoryRequest, username: string) {
    try {
        const userData = await Users.findOne({ where: { username } });
        const getUser = userData?.toJSON()
        if (!getUser) {
            return {
                success: false,
                message: "User not found"
            }
        }
        // Check if another category (not the same ID) has the same title (case-insensitive)
        const existingCategory = await Category.findOne({
            where: {
                [Op.and]: [
                    where(fn('LOWER', col('title')), updateCategoryReq.title.toLowerCase()),
                    { id: { [Op.ne]: updateCategoryReq.id } } // exclude the current record
                ]
            }
        });
        if (existingCategory) {
            return {
                success: false,
                message: "Category already exists"
            }
        }
        const category = await Category.update({
            title: updateCategoryReq.title,
            description: updateCategoryReq.description,
            status: updateCategoryReq.status,
            updated_by: getUser.id,
        }, { where: { id: updateCategoryReq.id } });
        console.info("category", category);
        return {
            success: true,
            message: "Category updated successfully",
        };
    } catch (error) {
        console.error("Error updating category:", error);
        const customLogData = {
            service_type: "updateCategory",
            type: "update_category_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to update category",
        };
    }
}
export async function deleteCategory(id: string, username: string) {
    try {
        const userData = await Users.findOne({ where: { username } });
        const getUser = userData?.toJSON()
        if (!getUser) {
            return {
                success: false,
                message: "User not found"
            }
        }
        const category = await Category.destroy({ where: { id } });
        console.info("category", category);
        return {
            success: true,
            message: "Category deleted successfully",
        };
    } catch (error) {
        console.error("Error deleting category:", error);
        const customLogData = {
            service_type: "deleteCategory",
            type: "delete_category_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to delete category",
        };
    }
}
export async function getCategoryAdminList(page: number, pageSize: number, search: string, username: string) {
    try {
        const category = await Category.findAndCountAll({
            where: {
                [Op.and]: [
                    search
                        ? {
                            [Op.or]: [
                                where(fn('LOWER', col('title')), {
                                    [Op.like]: `%${search.toLowerCase()}%`,
                                }),
                                where(fn('LOWER', col('description')), {
                                    [Op.like]: `%${search.toLowerCase()}%`,
                                }),
                            ],
                        }
                        : {},
                ],
            },
            offset: (page - 1) * pageSize,
            limit: pageSize
        });
        console.info("category", category);
        return {
            data: category.rows,
            total: category.count,
            page: page,
            pageSize: pageSize,
            success: true,
            message: "Category list fetched successfully",
        };
    } catch (error) {
        console.error("error getCategoryAdminList ========", error);
        const customLogData = {
            service_type: "getCategoryAdminList",
            type: "get_category_admin_list_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Category list fetched failed",
            data: [],
            total: 0,
            page: page,
            pageSize: pageSize,
        };
    }
}
