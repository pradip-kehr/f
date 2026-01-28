import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const NFC_TAGS_TABLE_NAME = 'nfc_tags';

export class NfcTags extends Model {
    declare id: string;
    declare token: string;
    declare target_type: string;
    declare target_id: string;
    declare tap_count: number;
    declare created_by: string;
    declare updated_by: string;
    declare deep_link: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}

export const NfcTagsTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    token: { type: DataTypes.STRING, allowNull: false, unique: true },
    target_type: { type: DataTypes.STRING, allowNull: false },
    target_id: { type: DataTypes.UUID, allowNull: false },
    tap_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    created_by: { type: DataTypes.UUID, allowNull: false },
    updated_by: { type: DataTypes.UUID, allowNull: false },
    deep_link: { type: DataTypes.STRING, allowNull: true },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initNfcTagsModel = (sequelize: Sequelize) => {
    NfcTags.init(NfcTagsTableType, {
        schema: "app_schema",
        sequelize,
        tableName: NFC_TAGS_TABLE_NAME,
        paranoid: true,
        timestamps: true,
    });
}
