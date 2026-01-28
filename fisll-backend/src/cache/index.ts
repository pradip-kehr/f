import Redis from 'ioredis';

console.log('REDIS_HOST', process.env.REDIS_HOST,process.env.REDIS_PORT);
const redis = new Redis({
    host: process.env.REDIS_HOST,
    port: parseInt(process.env.REDIS_PORT || '6379'),
    tls: {},
    connectTimeout: 3000,
    maxRetriesPerRequest: 2,
});

const getKey = (type: string, id: string | number) => `${type}:${id}`;

export const setCache = async (type: string, id: string | number, value: unknown, ttlInSeconds = 3600) => {
    const key = getKey(type, id);
    await redis.set(key, JSON.stringify(value), 'EX', ttlInSeconds);
};

export const getCache = async <T>(type: string, id: string | number | any): Promise<T | null> => {
    const key = getKey(type, id);
    const raw = await redis.get(key);
    return raw ? JSON.parse(raw) : null;
};

export const deleteCache = async (type: string, id: string | number) => {
    const key = getKey(type, id);
    await redis.del(key);
};

export const setCacheWithoutTtl = async (type: string, id: string | number, value: unknown) => {
    const key = getKey(type, id);
    await redis.set(key, JSON.stringify(value));
};
