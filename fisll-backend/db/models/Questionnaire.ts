import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const QUESTION_TABLE = 'questions';
export class Questions extends Model {
    declare id: string;
    declare section_id: string;
    declare question_text: string;
    declare question_description: string;
    declare question_type: string;
    declare correct_answer: string;
    declare question_options: string;
    declare is_required: boolean;
    declare status: string;
    declare order_number: number;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const QuestionsTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    section_id: { type: DataTypes.UUID, allowNull: false },
    question_text: { type: DataTypes.TEXT, allowNull: false },
    question_description: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    question_type: { type: DataTypes.STRING, allowNull: false }, //'text', 'checkbox', 'select', 'video', 'audio', 'doc'
    correct_answer: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    question_options: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    is_required: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    order_number: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: 'active' },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initQuestionModel = (sequelize: Sequelize) => {
    Questions.init(QuestionsTableType, {
        schema: "app_schema",
        sequelize,
        tableName: QUESTION_TABLE,
        paranoid: true, // Enable soft deletes
        timestamps: true, // Enable createdAt and updatedAt fields
    });
}
