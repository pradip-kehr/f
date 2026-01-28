import { DataTypes, Model, Sequelize, ModelAttributes } from "sequelize";


export class Tenant extends Model {
    declare id: string;
    declare name: string;
    declare email: string;
    declare phone: string;
    declare address: string;
    declare username: string;
    declare enable_mfa: boolean;
    declare profile_url: string;
    declare group: string;
    declare status: string;
    declare created_at: Date;
    declare updated_at: Date;
    declare deleted_at: Date;
}
export const TenantTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    name: { type: DataTypes.STRING(255), allowNull: false },
    email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    phone: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null },
    address: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    profile_url: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    username: { type: DataTypes.UUID, allowNull: false, defaultValue: null },
    group: { type: DataTypes.UUID, allowNull: false, defaultValue: null },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' },
    enable_mfa: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deleted_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null }
}
export const initTenantModel = (sequelize: Sequelize) => {
    Tenant.init(TenantTableType, {
schema:"app_schema",
        sequelize, tableName: 'tenant_table', timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
    });
}

