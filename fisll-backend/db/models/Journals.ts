import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const JournalsTableName = 'journals'


export class Journals extends Model {
    declare id: string;
    declare title: string;
    declare description: string;
    declare imageUrl: string;
    declare voiceNoteUrl: string;
    declare hashTag: string;
    declare created_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}

export const JournalsTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    imageUrl: { type: DataTypes.STRING, allowNull: true },
    voiceNoteUrl: { type: DataTypes.STRING, allowNull: true },
    hashTag: { type: DataTypes.STRING, allowNull: true },
    created_by: { type: DataTypes.UUID, allowNull: false },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null }
}
export const initJournalsModel = (sequelize: Sequelize) => {
    Journals.init(JournalsTableType, {
        schema: "app_schema",
        sequelize,
        tableName: JournalsTableName,
        timestamps: true,
        paranoid: true,
    });
}
