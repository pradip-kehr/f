import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const ReportsTableName = 'reports';

export class Reports extends Model {
    declare id: string;
    declare actor_id: string;
    declare target_id: string;
    declare type: string;
    declare reason: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}

export const ReportsTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    actor_id: { type: DataTypes.UUID, allowNull: false },
    target_id: { type: DataTypes.UUID, allowNull: false },
    type: { type: DataTypes.STRING, allowNull: false, defaultValue: 'GROUP' },
    reason: { type: DataTypes.STRING, allowNull: true },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initReportsModel = (sequelize: Sequelize) => {
    Reports.init(ReportsTableType, {
schema:"app_schema",
        sequelize,
        tableName: ReportsTableName,
        paranoid: true,
        timestamps: true
    });
}
