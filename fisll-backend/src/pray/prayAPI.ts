// import { Users } from "../../models";
// import { Pray } from "../../models/Pray";
import { Pray } from "../../db/models/Pray";
import { Users } from "../../db/models/Users";
import { getOptimizedImage } from "../helper";
import { addCustomLog } from "../helper/addCustomeLog";
import { createPrayRequest } from "../models/pray";
import { Op, where, fn, col } from "sequelize";

export async function getPray(page: number = 1, pageSize: number = 10, search: string = "", sortBy: string = "createdAt", sortOrder: "asc" | "desc" = "desc", username: string) {
    try {
        let userWhere;
        if (search) {

            // Full name search using CONCAT
            userWhere = where(
                fn('LOWER', fn('concat', col('first_name'), ' ', col('last_name'))),
                {
                    [Op.like]: `%${search.toLowerCase()}%`
                }
            );

        }
        const prayCreate = await Pray.findAndCountAll(
            {
                include: [
                    {
                        model: Users,
                        as: 'user',
                        attributes: ['id', 'first_name', 'last_name', 'email', 'profile_url'],
                        where: userWhere,
                    },
                ],
                limit: pageSize,
                offset: (page - 1) * pageSize,
                // order: [['createdAt', 'DESC']],
                order: [[sortBy, sortOrder]], // Use sortBy and sortOrder from the request
                distinct: true, // Ensure distinct results if using joins
                // nest: true,
                // raw: true
            }
        );

        console.info("Prayer response", {
            page: page,
            pageSize: pageSize,
            data: prayCreate.rows.map(row => row.toJSON()),
            total: prayCreate.count,
        })
        for (const pray of prayCreate.rows.map(row => row.toJSON())) {
            if (pray.user && pray.user.profile_url) {
                pray.user.profile_url = getOptimizedImage(pray?.user?.profile_url || "")
            }
        }
        return {
            message: "Pray fetched successfully",
            success: true,
            data: prayCreate.rows.map(row => row.toJSON()),
            page,
            pageSize,
            total: prayCreate.count,
        };
    } catch (error) {
        console.error("error getPray ========", error);
        const customLogData = {
            service_type: "getPray",
            type: "get_pray_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
            username: username
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Pray list fetched failed",
        };
    }
}

export async function createPray(data: createPrayRequest, username: string) {
    try {
        const prayCreate = await Pray.create({
            user_id: data?.user_id,
            event_id: data?.event_id,
            latitude: data?.latitude,
            longitude: data?.longitude,
            time: data?.time,
        });
        console.info("createPray Data", data, "createPray Response", prayCreate)
        return {
            message: "Pray created successfully",
            success: true
        };
    } catch (error) {
        console.error("createPray Error", error)
        const customLogData = {
            service_type: "createPray",
            type: "create_pray_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
            username: username
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to create Pray",
            success: false
        };
    }
}

export async function getPrayerUsersByDateRange(
    username: string,
    page: number = 1,
    pageSize: number = 10,
    startDate?: string,
    endDate?: string,
    search: string = ""
) {
    try {
        const { Op, where, fn, col } = require('sequelize');
        let start = startDate ? new Date(startDate) : new Date();
        let end = endDate ? new Date(endDate) : new Date();
        if (!startDate) {
            start.setDate(end.getDate() - 7);
        }
        end.setHours(23, 59, 59, 999);

        let userWhere;
        if (search) {
            userWhere = where(
                fn('LOWER', fn('concat', col('first_name'), ' ', col('last_name'))),
                {
                    [Op.like]: `%${search.toLowerCase()}%`
                }
            );
        }

        const prayList = await Pray.findAndCountAll({
            where: {
                createdAt: {
                    [Op.between]: [start, end],
                },
            },
            include: [
                {
                    model: Users,
                    as: 'user',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'profile_url'],
                    where: userWhere,
                },
            ],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [['createdAt', 'DESC']],
            nest: true,
            distinct: true,
            // raw: true
        });
        const list = prayList.rows.map((row) => row.toJSON());
        console.info("prayList", prayList);
        for (const pray of list) {
            if (pray.user && pray.user.profile_url) {
                pray.user.profile_url = getOptimizedImage(pray?.user?.profile_url)
            }
        }
        console.info("prayListprayListprayList ==>", list);
        return {
            message: "Prayer users fetched successfully for given date range",
            success: true,
            data: list,
            page,
            pageSize,
            total: prayList.count,
        };
    } catch (error) {
        console.error("getPrayerUsersByDateRange Error", error)
        const customLogData = {
            service_type: "getPrayerUsersByDateRange",
            type: "get_prayer_users_by_date_range_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
            username: username
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to get Prayer users for given date range",
            success: false
        };
    }
}
