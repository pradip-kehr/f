import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { ReelUser } from '../../src/models/reels';
import { VISIBILITY } from '../../src/comman/constance';
import { Challenges } from './Challenges';

export class Reels extends Model {
    declare id: string;
    declare name: string;
    declare description: string;
    declare category: string;
    declare created_by: string;
    declare updated_by: string;
    declare videoUrl: string;
    declare streamingUrl: string;
    declare video_sign_url: string;
    declare tags: string;
    declare thumbnail: string;
    declare duration: number;
    declare status: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare total_comments: number;
    declare total_likes: number;
    declare total_views: number;
    declare deep_link: string;
    declare challenge_id: string;
    declare course_id: string;
    declare visibility: string;
    declare is_challenge: boolean;
    declare location: string;
    declare has_audio: boolean;

    declare creator: ReelUser;
    declare challenge: Challenges;
}
export const ReelsTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    name: { type: DataTypes.STRING, allowNull: false, },
    description: { type: DataTypes.TEXT, allowNull: true, },
    category: { type: DataTypes.STRING, allowNull: true, },
    created_by: { type: DataTypes.UUID, allowNull: false, },
    updated_by: { type: DataTypes.UUID, allowNull: false, },
    videoUrl: { type: DataTypes.TEXT, allowNull: false, },
    streamingUrl: { type: DataTypes.TEXT, allowNull: true, },
    tags: { type: DataTypes.TEXT, allowNull: true, defaultValue: null, },
    thumbnail: { type: DataTypes.TEXT, allowNull: true, },
    duration: { type: DataTypes.FLOAT, allowNull: true, defaultValue: 0, },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: 'pending', }, // Status can be 'processing', 'active', 'inactive', 'deleted', 'draft'
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null, },
    total_comments: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0, },
    total_likes: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0, },
    total_views: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    deep_link: { type: DataTypes.TEXT, allowNull: true, },
    challenge_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    course_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    share_count: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    visibility: { type: DataTypes.STRING, allowNull: true, defaultValue: VISIBILITY.public.value },
    is_challenge: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: false },
    location: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    has_audio: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: true },
}
export const initReelsModel = (sequelize: Sequelize) => {
    Reels.init(ReelsTableType, {
        schema: "app_schema",
        sequelize,
        tableName: 'reels',
    });
}
