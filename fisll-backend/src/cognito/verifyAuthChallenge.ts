
const MAGIC_LINK_TIMEOUT = 3 * 60 * 1000; // 3 minutes
exports.handler = async (event: any, context: any, callback: any) => {
    console.info("🔹 VerifyAuthChallengeResponse Trigger:", JSON.stringify(event, null, 2));

    const challengeAnswer = event.request.challengeAnswer;
    const privateParams = event.request.privateChallengeParameters || {};
    console.info("🔹 Private Challenge Parameters:", privateParams);
    // **Step 1: Check if this is Magic Link verification**
    if (privateParams.challenge) {
        const [authChallenge, timestamp] = privateParams.challenge.split(',');
        if (!authChallenge || !timestamp) {
            console.warn("⚠️ Missing Magic Link parameters.");
            event.response.answerCorrect = false;
            return callback(null, event);
        }

        console.info("MAGIC_LINK_TIMEOUT", Date.now(), timestamp, MAGIC_LINK_TIMEOUT)
        // ✅ **Validate Magic Link**
        if (challengeAnswer === authChallenge && Date.now() <= Number(timestamp) + MAGIC_LINK_TIMEOUT) {
            console.info("✅ Magic Link validated successfully.");
            event.response.answerCorrect = true;

            // const user: any = {
            //   UserPoolId: process.env.USER_POOL,
            //   Username: event.userName,
            //   UserAttributes: [
            //     {
            //       Name: "custom:authChallenge",
            //       Value: "",
            //     },
            //   ],
            // };
            // await cognitoIdp.adminUpdateUserAttributes(user).promise();


            return callback(null, event);
        }else{
          console.info("MAGIC_LINK_TIMEOUT", "TIMEOUT")
        }
    }

    // **Step 2: Check if this is MFA OTP verification**
    if (privateParams.answer) {

        console.info("🔹 Validating MFA OTP...", challengeAnswer, privateParams.answer);
        if (challengeAnswer === privateParams.answer) {
            console.info("✅ MFA OTP validated successfully.");
            event.response.answerCorrect = true;
            return callback(null, event);
        } else {
            console.warn("❌ Invalid MFA OTP.");
            event.response.answerCorrect = false;
            return callback(null, event);
        }
    }

    // ❌ **If no valid challenge type found, fail authentication**
    console.error("❌ Unknown challenge state. Authentication failed.");
    event.response.answerCorrect = false;
    return callback(null, event);
};
