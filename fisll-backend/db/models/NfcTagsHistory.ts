import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const NFC_TAGS_HISTORY_TABLE_NAME = 'nfc_tags_history';

export class NfcTagsHistory extends Model {
    declare id: string;
    declare nfc_tag_id: string;
    declare user_id: string;
    declare token: string;
    declare device_id: string;
    declare device_version: string;
    declare device_type: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}

export const NfcTagsHistoryTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    nfc_tag_id: { type: DataTypes.UUID, allowNull: false },
    user_id: { type: DataTypes.UUID, allowNull: false },
    token: { type: DataTypes.STRING, allowNull: false },
    device_id: { type: DataTypes.STRING, allowNull: true },
    device_version: { type: DataTypes.STRING, allowNull: true },
    device_type: { type: DataTypes.STRING, allowNull: true },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initNfcTagsHistoryModel = (sequelize: Sequelize) => {

    NfcTagsHistory.init(NfcTagsHistoryTableType, {
        schema: "app_schema",
        sequelize,
        tableName: NFC_TAGS_HISTORY_TABLE_NAME,
        paranoid: true,
        timestamps: true,
    });
}
