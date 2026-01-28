import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { GROUP_TYPE } from '../../src/group/groupsType';
import { appendToS3JsonFile, GenaralAppendToS3JsonFile, maskBadWord } from '../../src/helper';
import { addCustomLog } from '../../src/helper/addCustomeLog';

export const GroupsTableName = 'groups'

export class Groups extends Model {
    declare id: string;
    declare name: string;
    declare description: string;
    declare avatar: string;
    declare avatar_process: string
    declare created_by: string;
    declare total_members: number;
    declare agora_channel_id: string;
    declare invite_link: string;
    declare admin_only: boolean;
    declare allow_member_forum: boolean;
    declare allow_forum: boolean;
    declare allow_member_leave: boolean;
    declare type: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}

export const GroupsTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    avatar: { type: DataTypes.STRING, allowNull: true },
    created_by: { type: DataTypes.UUID, allowNull: false },
    total_members: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    agora_channel_id: { type: DataTypes.STRING, allowNull: true },
    admin_only: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    allow_member_forum: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    allow_forum: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    allow_member_leave: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    avatar_process: { type: DataTypes.STRING, allowNull: true, defaultValue: 'pending' }, // pending, completed, failed
    type: { type: DataTypes.STRING, allowNull: false, defaultValue: GROUP_TYPE.PUBLIC }, // type can be 'public' | 'private' | 'cohert'
    invite_link: { type: DataTypes.STRING, allowNull: true },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null }
}
export const initGroupsModel = (sequelize: Sequelize) => {
    Groups.init(GroupsTableType, {
        schema: "app_schema",
        sequelize,
        tableName: GroupsTableName,
        timestamps: true,
        paranoid: true,
    });

    Groups.beforeCreate(async (instance: any, options: any) => {
        const fieldsToCheck = ["name", "description"];
        fieldsToCheck.forEach(field => {
            if (instance.changed(field)) {
                const value = instance.get(field) || "";
                const cleaned = maskBadWord(value) // your bad word filter
                instance.set(field, cleaned); // update before saving      
            }
        });
        console.info("Changed Values:", JSON.stringify(instance));
        // You can also return it if using in a wrapper function
        return instance;
    });

    Groups.beforeUpdate(async (instance: any, options: any) => {
        const fieldsToCheck = ["name", "description"];
        fieldsToCheck.forEach(field => {
            if (instance.changed(field)) {
                const value = instance.get(field) || "";
                const cleaned = maskBadWord(value) // your bad word filter
                instance.set(field, cleaned); // update before saving        
            }
        });
        console.info("Changed Values:", JSON.stringify(instance));
        // You can also return it if using in a wrapper function
        return instance;
    });

    Groups.afterUpdate(async (instance: any, options: any) => {
        const changes = instance.changed();
        console.info("Start afterUpdate", instance);
        if (!changes) return;
        const logs = changes.map((field: string) => ({
            field,
            oldValue: instance.previous(field),
            newValue: instance[field],
        }));
        console.info("logslogslogslogs============>", logs);
        const bucket = process.env.FISLL_ASSETS_BUCKET || "";
        const key = `group-logs/${instance.username}.json`; // Unique key for the image
        const groupInfo = { type: "profile", data: JSON.stringify(logs), created_at: new Date().toISOString() }
        const datakey = "profile_update";
    });
}
