import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
export const SECTION_PROGRESS_TABLE_NAME = 'section_progress';
export class SectionProgress extends Model {
    declare id: string;
    declare section_id: string;
    declare user_id: string;
    declare is_completed: boolean;
    declare progress: number;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const SectionProgressTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    section_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, },
    user_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, },
    is_completed: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: false },
    progress: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initSectionProgressModel = (sequelize: Sequelize) => {
    SectionProgress.init(SectionProgressTableType, {
        schema: "app_schema",
        sequelize,
        tableName: SECTION_PROGRESS_TABLE_NAME,
        timestamps: true,
        paranoid: true
    });
}
