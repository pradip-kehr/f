exports.handler = async (event: any, context: any, callback: any) => {
  console.info("defineAuthChallenge event:", JSON.stringify(event));
  const session = event.request.session || [];
  const userMfaEnabled = event.request.userAttributes["custom:enable_mfa"];
  // Handle SRP_A → PASSWORD_VERIFIER
  if (
    event.request.session.length == 1 &&
    event.request.session[0].challengeName == "SRP_A"
  ) {
    event.response.issueTokens = false;
    event.response.failAuthentication = false;
    event.response.challengeName = "PASSWORD_VERIFIER";
    return callback(null, event);
  }

  // Handle PASSWORD_VERIFIER → MFA/CUSTOM_CHALLENGE or Token
  if (
    event.request.session.length == 2 &&
    event.request.session[1].challengeName == "PASSWORD_VERIFIER" &&
    event.request.session[1].challengeResult == true
  ) {
    if (userMfaEnabled === "true") {
      event.response.issueTokens = false;
      event.response.failAuthentication = false;
      event.response.challengeName = "CUSTOM_CHALLENGE"; // MFA goes here
      return callback(null, event);
    } else {
      event.response.issueTokens = true;
      event.response.failAuthentication = false;
      return callback(null, event);
    }
  }

  if (tooManyFailedAttempts(event)) {
    event.response.issueTokens = false;
    event.response.failAuthentication = true;
  } else if (successfulMagicLink(event) && successfulMfa(event)) {
    console.info("Both Magic Link and MFA verified. Issuing tokens.");
    event.response.issueTokens = true;
    event.response.failAuthentication = false;
  } else if (successfulMagicLink(event) && userMfaEnabled === "true") {
    console.info("Magic Link verified. MFA required.");
    event.response.issueTokens = false;
    event.response.failAuthentication = false;
    event.response.challengeName = "CUSTOM_CHALLENGE";
  } else if (successfulMagicLink(event) && userMfaEnabled !== "true") {
    console.info("Magic Link verified. No MFA required. Issuing tokens.");
    event.response.issueTokens = true;
    event.response.failAuthentication = false;
  } else if (successfulMfa(event)) {
    console.info("MFA verified. Issuing tokens.");
    event.response.issueTokens = true;
    event.response.failAuthentication = false;
  } else {
    console.info("Presenting Magic Link Challenge.");
    event.response.issueTokens = false;
    event.response.failAuthentication = false;
    event.response.challengeName = "CUSTOM_CHALLENGE";
  }

  console.info("tooManyFailedAttempts", tooManyFailedAttempts(event));
  console.info("successfulMfa", successfulMfa(event));  
  console.info("Final defineAuthChallenge event:", JSON.stringify(event));  
  return callback(null, event);
};

const notCustomChallenge = (event: any) =>
  event.request.session &&
  event.request.session.some(
    (attempt: any) =>
      attempt.challengeName !== "CUSTOM_CHALLENGE"
  );

const tooManyFailedAttempts = (event: any) =>
  event.request.session &&
  event.request.session.length >= 5 &&
  event.request.session.some(
    (attempt: any) => attempt.challengeResult === false
  );
// event.request.session.slice(-1)[0].challengeResult === false;

const successfulMagicLink = (event: any) =>
  event.request.session &&
  event.request.session.some(
    (attempt: any) =>
      attempt.challengeName === "CUSTOM_CHALLENGE" &&
      attempt.challengeMetadata === "MAGIC_LINK" &&
      attempt.challengeResult === true
  );

const successfulMfa = (event: any) =>
  event.request.session &&
  event.request.session.some(
    (attempt: any) =>
      attempt.challengeName === "CUSTOM_CHALLENGE" &&
      attempt.challengeMetadata.includes("MFA_CODE") &&
      attempt.challengeResult === true
  );
