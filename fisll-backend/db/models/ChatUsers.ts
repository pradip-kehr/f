import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export class ChatUsers extends Model {
    declare id: string;
    declare actor_id: string;
    declare target_user_id: string;
    declare is_favourite: boolean;
    declare is_muted: boolean;
    declare clearedAt: Date;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}

export const ChatUsersTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    actor_id: { type: DataTypes.UUID, allowNull: false },
    target_user_id: { type: DataTypes.UUID, allowNull: false },
    is_favourite: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    is_muted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    clearedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initChatUsersModel = (sequelize: Sequelize) => {
    ChatUsers.init(ChatUsersTableType, {
schema:"app_schema",
        sequelize,
        tableName: 'chat_users',
        paranoid: true,
        timestamps: true
    });
};

