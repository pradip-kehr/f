import { getAppSecrets } from "../comman/secrets";
import { initPIIKey } from "./pii-crypto";

export const cryptoReady = (async () => {
  const secrets = await getAppSecrets();
  initPIIKey(secrets.PII_SECRET_KEY);
})();
