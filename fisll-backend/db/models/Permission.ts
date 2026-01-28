import { DataTypes, Model, Sequelize, ModelAttributes } from "sequelize";

export class Permission extends Model {
    declare id: string;
    declare module_id: string;
    declare role_id: string;
    declare can_view: boolean;
    declare can_create: boolean;
    declare can_update: boolean;
    declare can_delete: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const PermissionTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    module_id: { type: DataTypes.UUID, allowNull: false },
    role_id: { type: DataTypes.UUID, allowNull: false },
    can_view: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    can_create: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    can_update: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    can_delete: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null }
}

export const initPermissionModel = (sequelize: Sequelize) => {
    Permission.init(PermissionTableType, {
        schema: "app_schema",
        sequelize,
        tableName: 'permissions',
        timestamps: true,
        paranoid: true,
    });
}
