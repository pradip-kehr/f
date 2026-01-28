import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const GAMIFICATION_PROGRESS_TABLE = "gamification_progress";
export class GamiFicationProgress extends Model {
    declare id: string;
    declare user_id: string;
    declare condition_id: string;
    declare type_id: string;
    declare progress: number;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare total_progress: number;
}
export const GamiFicationProgressTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    user_id: { type: DataTypes.UUID, allowNull: false },
    condition_id: { type: DataTypes.UUID, allowNull: false },
    type_id: { type: DataTypes.UUID, allowNull: false },
    progress: { type: DataTypes.FLOAT, allowNull: false },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initGamiFicationProgressModel = (sequelize: Sequelize) => {
    GamiFicationProgress.init(GamiFicationProgressTableType, {
        schema: "app_schema",
        sequelize,
        tableName: GAMIFICATION_PROGRESS_TABLE,
        paranoid: true,
        timestamps: true,
    });
}
