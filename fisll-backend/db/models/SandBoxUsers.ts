import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
export const SAND_BOX_USERS_TABLE_NAME = 'sandbox_users';
export class SandBoxUsers extends Model {
    declare id: string;
    declare user_id: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const SandBoxUsersTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    user_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initSandBoxUsersModel = (sequelize: Sequelize) => {
    SandBoxUsers.init(SandBoxUsersTableType, {
schema:"app_schema",
        sequelize,
        tableName: SAND_BOX_USERS_TABLE_NAME,
        timestamps: true,
        paranoid: true
    });
}
