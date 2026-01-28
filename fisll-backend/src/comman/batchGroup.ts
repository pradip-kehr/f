export const  createBatches = async (array:any, batchSize:number) => {
    const batches = [];
    for (let i = 0; i < array.length; i += batchSize) {
        const batch = array.slice(i, i + batchSize);
        batches.push(batch);
    }
    return batches;
}