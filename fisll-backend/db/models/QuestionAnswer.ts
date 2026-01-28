import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const QUESTION_ANSWER_TABLE = 'question_answers';
export class QuestionAnswer extends Model {
    declare id: string;
    declare question_id: string;
    declare answer: string;
    declare selected_options: string;
    declare user_id: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const QuestionAnswerTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    question_id: { type: DataTypes.UUID, allowNull: false },
    answer: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    selected_options: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    user_id: { type: DataTypes.UUID, allowNull: false },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initQuestionAnswerModel = (sequelize: Sequelize) => {
    QuestionAnswer.init(QuestionAnswerTableType, {
        schema: "app_schema",
        sequelize,
        tableName: QUESTION_ANSWER_TABLE,
        paranoid: true, // Enable soft deletes
        timestamps: true, // Enable createdAt and updatedAt fields
    });
}
