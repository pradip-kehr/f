import { DataTypes, Model, ModelAttributes, Op, Sequelize, } from "sequelize";
import { USER_LEVEL } from "../../src/comman/constance";
import { v4 as uuidv4 } from "uuid";
import { appendToS3JsonFile, GenaralAppendToS3JsonFile, maskBadWord, storeUserLogActivity } from "../../src/helper";
import { SystemSettingsLevel } from "./SystemSettingsLevel";
import { Titles } from "./Titles";
import { BlockFriends } from "./BlockFriends";
import { CourseTasks } from "./CourseTasks";
import { Roles } from "./Role";
import { decryptPII, encryptPII } from "../../src/helper/pii-crypto";

export class Users extends Model {
    declare id: string;
    declare first_name: string;
    declare last_name: string;
    declare email: string;
    declare about: string;
    declare username: string;
    declare agora_user_id: string;
    declare group: string;
    declare phone: string;
    declare tenant_id: string;
    // Additional fields
    declare display_name: string;
    declare country_code: string;
    declare enable_mfa: boolean;
    declare profile_url: string;
    declare notification: boolean;
    declare status: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare modules: any;
    declare image_proccess: string
    declare fcm_token: string
    declare xp_points: number
    declare referral_code: string
    declare referral_by: string
    declare level: string
    declare last_active: Date
    declare latitude: string
    declare longitude: string
    declare current_level: string
    declare current_sub_title: string
    declare current_title: string

    declare gamification_level: SystemSettingsLevel
    declare current_title_info: Titles
    declare blockedUsers: BlockFriends[]
    declare role: Roles
    declare course_tasks: CourseTasks[]
}

function processWhereClause(whereClause: any) {
    const encryptedFields = ["username", 'email', 'display_name'];

    for (const field of encryptedFields) {
        // console.log('===>whereClause[field]', whereClause[field])
        if (!whereClause[field]) continue;

        const condition = whereClause[field];
        // console.log('===>typeof condition', typeof condition)
        // Direct string
        if (typeof condition === "string") {
            // console.log('===before for string>whereClause[field]', whereClause[field])
            whereClause[field] = encryptPII(condition.trim());
            // console.log('===after for string>whereClause[field]', whereClause[field])
        }
        // Operator object
        else if (typeof condition === "object") {
            // console.log('===>condition[Op.ne]', condition[Op.ne])
            // ---------- Op.ne ----------
            if (typeof condition[Op.ne] === "string") {
                condition[Op.ne] = encryptPII(condition[Op.ne].trim());
                // console.log('===for ne>condition[Op.ne]', condition[Op.ne])
            }
            // console.log('===>condition[Op.in]', condition[Op.in])
            // ---------- Op.in ----------
            if (Array.isArray(condition[Op.in])) {
                condition[Op.in] = condition[Op.in].map((v: string) =>
                    encryptPII(v.trim())
                );
                // console.log('===for in>condition[Op.in]', condition[Op.in])
            }

            // ---------- Op.notIn ----------
            if (Array.isArray(condition[Op.notIn])) {
                condition[Op.notIn] = condition[Op.notIn].map((v: string) =>
                    encryptPII(v.trim())
                );
                // console.log('===for notIn>condition[Op.notIn]', condition[Op.notIn])
            }
        }
        // Handle Op.or and Op.and recursively
        // if (whereClause[Op.or]) {
        //     whereClause[Op.or].forEach((clause: any) => processWhereClause(clause));
        // }
        // if (whereClause[Op.and]) {
        //     whereClause[Op.and].forEach((clause: any) => processWhereClause(clause));
        // }

    }
}
export const UsersTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    first_name: {
        type: DataTypes.TEXT, allowNull: false,
        // get() {
        //     return decryptPII(this.getDataValue("first_name"))
        // },
        // set(value: string | null) {
        //     return this.setDataValue("first_name", encryptPII(value));
        // }
    },
    last_name: {
        type: DataTypes.TEXT, allowNull: false,
        // get() {
        //     return decryptPII(this.getDataValue("last_name"))
        // },
        // set(value: string | null) {
        //     return this.setDataValue("last_name", encryptPII(value));
        // }
    },
    email: {
        type: DataTypes.TEXT, allowNull: true, defaultValue: null,
        get() {
            return decryptPII(this.getDataValue("email"))
        },
        set(value: string | null) {
            return this.setDataValue("email", encryptPII(value));
        }
    },
    about: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    username: {
        type: DataTypes.TEXT, allowNull: true, defaultValue: null,
        get() {
            return decryptPII(this.getDataValue("username"))
        },
        set(value: string | null) {
            return this.setDataValue("username", encryptPII(value));
        }
    },
    agora_user_id: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null },
    group: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    phone: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null },
    tenant_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    display_name: {
        type: DataTypes.TEXT, allowNull: true, defaultValue: null,
        get() {
            return decryptPII(this.getDataValue("display_name"))
        },
        set(value: string | null) {
            return this.setDataValue("display_name", encryptPII(value));
        }
    },
    country_code: { type: DataTypes.STRING(30), allowNull: true, defaultValue: null },
    profile_url: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    notification: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    enable_mfa: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'active' },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    image_proccess: { type: DataTypes.STRING(20), allowNull: true, defaultValue: null },
    fcm_token: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    xp_points: { type: DataTypes.FLOAT, allowNull: true, defaultValue: 0 },
    referral_code: { type: DataTypes.STRING(20), allowNull: true, defaultValue: () => generateRefferalUUIDCode() },
    referral_by: { type: DataTypes.STRING(20), allowNull: true, defaultValue: null },
    level: { type: DataTypes.TEXT, allowNull: true, defaultValue: USER_LEVEL.member.value },
    last_active: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    latitude: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    longitude: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    current_level: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    current_sub_title: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    current_title: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
}
export const initUserModel = (sequelize: Sequelize) => {
    Users.init(
        UsersTableType,
        {
            schema: "app_schema",
            sequelize,
            tableName: 'users',
        }
    );
    Users.beforeCreate(async (instance: any, _options: any) => {
        const fieldsToCheck = ["first_name", "last_name", "about"];
        fieldsToCheck.forEach(field => {
            if (instance.changed(field)) {
                const value = instance.get(field) || "";
                const cleaned = maskBadWord(value) // your bad word filter
                instance.set(field, cleaned); // update before saving      
            }
        });
        // You can also return it if using in a wrapper function
        return instance;
    });

    Users.beforeUpdate(async (instance: any, _options: any) => {
        const fieldsToCheck = ["first_name", "last_name", "about"];
        fieldsToCheck.forEach(field => {
            if (instance.changed(field)) {
                const value = instance.get(field) || "";
                const cleaned = maskBadWord(value) // your bad word filter
                instance.set(field, cleaned); // update before saving        
            }
        });
        // You can also return it if using in a wrapper function
        return instance;
    });

    Users.beforeBulkUpdate((options) => {
        if (!options.where) return;
        processWhereClause(options.where);
    })

    Users.afterUpdate(async (instance: any, _options: any) => {
        const changes = instance.changed();
        if (!changes) return;
        const logs = changes.map((field: string) => ({
            field,
            oldValue: instance.previous(field),
            newValue: instance[field],
        }));
        const tableName = process.env.USER_LOG_ACTIVITY_TABLE;
        const userInfo = { type: "profile", data: JSON.stringify(logs), created_at: new Date().toISOString() }
        const datakey = "profile_update";
        if (tableName && instance?.dataValues?.id) {
            await storeUserLogActivity(instance?.dataValues?.id, datakey, userInfo, tableName)
        }
    });

    Users.beforeFind((options: any) => {
        // console.log('===>options', options.where)
        if (!options.where) return;
        processWhereClause(options.where);
    });
};

export function generateRefferalUUIDCode() {
    // Generate UUID
    const uuid = uuidv4().replace(/-/g, "");
    // Convert part of it to base36 and take first 6 characters
    return parseInt(uuid.substring(0, 8), 16).toString(36).substring(0, 6).toUpperCase();
}
