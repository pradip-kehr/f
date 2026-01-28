import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { Users } from './Users';
import { ModuleSections } from './ModuleSections';

export const REFERRAL_EVIDENCE_TABLE_NAME = 'referral_evidence';
export class ReferralEvidence extends Model {
    declare id: string;
    declare course_id: string;
    declare module_id: string;
    declare section_id: string;
    declare user_id: string;
    declare status: string;
    declare type: string; // evidence type,short reflection
    declare content_file_type: string; // video, image, audio    
    declare source: string;
    declare thumbnail: string;
    declare tags: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare user: Users;
    declare section: ModuleSections;
}
export const ReferralEvidenceTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    course_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    module_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    section_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    user_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    status: { type: DataTypes.STRING, allowNull: true, defaultValue: 'uploaded' },
    type: { type: DataTypes.STRING, allowNull: true, defaultValue: 'evidence' }, // evidence type,short reflection
    content_file_type: { type: DataTypes.STRING, allowNull: true, defaultValue: null }, // video, image, text
    source: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    thumbnail: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    tags: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initReferralEvidenceModel = (sequelize: Sequelize) => {
    ReferralEvidence.init(ReferralEvidenceTableType, {
schema:"app_schema",
        sequelize,
        tableName: REFERRAL_EVIDENCE_TABLE_NAME,
        timestamps: true,
        paranoid: true
    });
}
