import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { Reels } from './Reels';
import { Courses } from './Courses';
import { challengeUser } from '../../src/models/chatUsers';

export const CHALLENGES_TABLE_NAME = 'challenges';
export class Challenges extends Model {
    declare id: string;
    declare title: string;
    declare description: string;
    declare xp: number;
    declare course_id: string;
    declare instructions: string;
    declare video_url: string;
    declare status: string;
    declare internal_status: string;
    declare created_by: string;
    declare updated_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare tags: string;
    declare reels: Reels[];
    declare course: Courses;
    declare creator: challengeUser;
    declare thumbnail: string;
    declare total: number;
    declare total_active: number;
    declare total_inactive: number;
    declare total_draft: number;
    declare auto_approve: boolean;
}
export const ChallengesTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    description: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    instructions: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    xp: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    course_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    status: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    internal_status: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    video_url: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    created_by: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    updated_by: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    tags: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    auto_approve: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: true },
}

export const initChallengesModel = (sequelize: Sequelize) => {
    Challenges.init(ChallengesTableType, {
        schema: "app_schema",
        sequelize,
        tableName: CHALLENGES_TABLE_NAME,
        timestamps: true,
        paranoid: true
    });
};

