import { Sequelize } from 'sequelize';
import { getAppSecrets } from '../src/comman/secrets';
import { DsqlSigner } from '@aws-sdk/dsql-signer';

let sequelize: Sequelize | null = null;

export const getSequelize = async (): Promise<Sequelize> => {
    if (sequelize) {
        return sequelize;
    }

    const secret = await getAppSecrets();
    const clusterEndpoint = secret.DB_CLUSTER_ENDPOINT;
    const user = secret.DB_USER;
    const region = secret.AWS_REGION;
    console.info("getSequelize called");
    sequelize = new Sequelize('postgres', user, '', {
        host: clusterEndpoint,
        port: 5432,
        dialect: 'postgres',
        dialectModule: require('pg'),
        logging: false,
        timezone: 'UTC',
        dialectOptions: {
            ssl: {
                require: true,
                rejectUnauthorized: false,
            },
            keepAlive: true,
            clientMinMessages: 'ignore',
        },
        pool: {
            max: 2,
            min: 0,
            idle: 0,
            acquire: 3000,
            evict: 15 * 60 * 1000,
        },
        hooks: {
            beforeConnect: async (config: any) => {
                const signer = new DsqlSigner({
                    hostname: clusterEndpoint,
                    region,
                });
                config.password = await signer.getDbConnectAdminAuthToken();
            },
        },
    });

    return sequelize;
};
