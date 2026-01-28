import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { CourseModules } from './CourseModules';
import { Challenges } from './Challenges';
import { SystemSettingsXp } from './SystemSettingsXp';
export const USER_EARN_XP_TABLE_NAME = 'user_earn_xp';

export class UserEarnXP extends Model {
    declare id: string;
    declare user_id: string;
    declare module_id: string;
    declare challenge_id: string;
    declare earned_xp: number;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare module: CourseModules;
    declare challenge: Challenges;
    declare gamification_xp_id: string;
    declare gamification_xp: SystemSettingsXp;
}
export const UserEarnXPTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    user_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, },
    module_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null, },
    challenge_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null, },
    earned_xp: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    gamification_xp_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null, },
}
export const initUserEarnXPModel = (sequelize: Sequelize) => {
    UserEarnXP.init(UserEarnXPTableType, {
        schema: "app_schema",
        sequelize,
        tableName: USER_EARN_XP_TABLE_NAME,
        timestamps: true,
        paranoid: true
    });
}
