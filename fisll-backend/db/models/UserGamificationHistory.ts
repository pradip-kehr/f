import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { Titles } from './Titles';


export const UserGamaficationHistoryTableName = 'user_gamification_history';

export class UserGamificationHistory extends Model {
    [x: string]: any;
    declare id: string;
    declare type_id: string;
    declare user_id: string;
    declare type: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;

    declare title: Titles;
}
export const UserGamificationHistoryTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    type_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, },
    user_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, },
    type: { type: DataTypes.STRING(255), allowNull: false },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null, },
}
export const initUserGamificationHistoryModel = (sequelize: Sequelize) => {

    UserGamificationHistory.init(UserGamificationHistoryTableType, {
        schema: "app_schema",
        sequelize,
        tableName: UserGamaficationHistoryTableName,
        paranoid: true,
        timestamps: true,
    });
}
