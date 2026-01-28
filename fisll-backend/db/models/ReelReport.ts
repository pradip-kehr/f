import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const REEL_REPORT_TABLE = 'reel_report';
export class ReelReport extends Model {
    declare id: string;
    declare reel_id: string;
    declare user_id: string;
    declare reason: number;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const ReelReportTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    reel_id: { type: DataTypes.UUID, allowNull: false, },
    user_id: { type: DataTypes.UUID, allowNull: false, },
    reason: { type: DataTypes.INTEGER, allowNull: false, },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null, },
}
export const initReelReportModel = (sequelize: Sequelize) => {
    ReelReport.init(ReelReportTableType, {
        schema: "app_schema",
        sequelize,
        tableName: REEL_REPORT_TABLE,
        timestamps: true,
        paranoid: true,
    });
}
