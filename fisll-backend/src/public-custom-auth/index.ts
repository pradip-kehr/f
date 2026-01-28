export const handler: any = async (event: any) => {
  return {
    isAuthorized: true,
    resolverContext: {
      user_id: "123",
      role: "admin",
    },
    ttlOverride: 300,
  };
};