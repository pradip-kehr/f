import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

exports.handler = async (event: any, context: any, callback: any) => {
    console.info("createAuthChallenge Event:", JSON.stringify(event));
    // const sns = new AWS.SNS();
    const ses = new SESClient({ region: process.env.AWS_REGION });
    const userSub = event.request.userAttributes.sub;
    const email = event.request.userAttributes.email;
    const session = event.request.session || [];    
    if (event.request.challengeName === "CUSTOM_CHALLENGE" && session.length === 0) {
        // console.info("Creating Magic Link Challenge...");              
        // event.response.publicChallengeParameters = {
        //     email: email,
        // };
        // event.response.privateChallengeParameters = {
        //     challenge: event.request.userAttributes["custom:authChallenge"],
        // };
        // event.response.challengeMetadata = "MAGIC_LINK";
    } else if (event.request.challengeName === "CUSTOM_CHALLENGE" && session.length === 1) {                
        if (session[0].challengeResult === false) {
            console.info("Magic Link verification failed. Too many failed attempts.");
            event.response.failAuthentication = true;
            return callback(null, event);        
        }                       
        const mfaCode = Math.floor(100000 + Math.random() * 900000).toString();                        
        try {
            const params = {
                Destination: { ToAddresses: [email] },
                Message: {
                    Body: {
                        Html: {
                            Data: emailTemplate(mfaCode)
                        }
                    },
                    Subject: { Data: "Your MFA Verification Code" },
                },
                Source: "info@saasified.me",
            };

            if (
                !event.request.session.some(
                  (s: any) =>
                    s.challengeName === "CUSTOM_CHALLENGE" && !s.challengeResult
                )
              ) {
                await ses.send(new SendEmailCommand(params));
                console.info(`MFA Code sent to ${email}`);
                // event.response.publicChallengeParameters = { email };
                event.response.publicChallengeParameters = {
                    USERNAME: userSub,
                    CODE_DELIVERY_DELIVERY_MEDIUM: "SMS",
                    CODE_DELIVERY_DESTINATION: email.replace(/(.{4}).+(@.{2})/, "$1****$2"),
                };
                event.response.privateChallengeParameters = { answer: mfaCode };
                event.response.challengeMetadata = `MFA_CODE:${mfaCode}:0`;
              } else {
                const firstData = event.request.session.find((s: any) => s.challengeName === "CUSTOM_CHALLENGE");
                // event.response.publicChallengeParameters = { email };
                event.response.publicChallengeParameters = {
                    USERNAME: userSub,
                    CODE_DELIVERY_DELIVERY_MEDIUM: "SMS",
                    CODE_DELIVERY_DESTINATION: email.replace(/(.{2}).+(@.{2})/, "$1****$2"),
                };
                event.response.privateChallengeParameters = { answer: firstData?.challengeMetadata?.split(":")?.[1] };
                event.response.challengeMetadata = `MFA_CODE:${firstData?.challengeMetadata?.split(":")?.[1]}:0`;
              }
        } catch (error) {
            console.error("Failed to send MFA email:", error);
            throw new Error("Failed to send MFA code. Please try again later.");
        }
    }else if(event.request.challengeName === "CUSTOM_CHALLENGE" && session.length == 2 && event.request.session.some((s: any) => s.challengeName === "PASSWORD_VERIFIER" && s.challengeResult) ) {                
        console.info("Generating SMS MFA Code...");
        const mfaCode = Math.floor(100000 + Math.random() * 900000).toString();            
        try {
            const params = {
                Destination: { ToAddresses: [email] },
                Message: {
                    Body: {
                        Html: {
                            Data: emailTemplate(mfaCode)
                        }
                    },
                    Subject: { Data: "Your MFA Verification Code" },
                },
                Source: "info@saasified.me",
            };
            await ses.send(new SendEmailCommand(params));
            console.info(`Cutome MFA Code sent to ${email}`);
            // event.response.publicChallengeParameters = { email };
            event.response.publicChallengeParameters = {
                USERNAME: userSub,
                CODE_DELIVERY_DELIVERY_MEDIUM: "SMS",
                CODE_DELIVERY_DESTINATION: email.replace(/(.{2}).+(@.{2})/, "$1****$2"),
            };
            event.response.privateChallengeParameters = { answer: mfaCode };
            event.response.challengeMetadata = `MFA_CODE:${mfaCode}:0`;
        } catch (error) {
            console.error("Failed to send MFA email:", error);
            throw new Error("Failed to send MFA code. Please try again later.");
        }

    } else if (event.request.challengeName === "CUSTOM_CHALLENGE" && session.length > 1) {
        console.info("Retrying OTP verification...");                                
        const lastChallenge = session[session.length - 1];
        if (!lastChallenge.challengeMetadata || !lastChallenge.challengeMetadata.startsWith("MFA_CODE")) {
            console.error("No OTP metadata found! Failing authentication.");
            event.response.failAuthentication = true;
            return callback(null, event);
        }
        let [_, expectedOtp, failedAttempts] = lastChallenge.challengeMetadata.split(":");
        failedAttempts = parseInt(failedAttempts, 10) + 1;
        if (failedAttempts >= 3) {
            console.info("❌ Too many failed OTP attempts.");
            event.response.failAuthentication = true;
        } else {
            console.info(`⚠️ OTP failed. Attempts remaining: ${3 - failedAttempts}`);
            event.response.publicChallengeParameters = {
                USERNAME: userSub,
                CODE_DELIVERY_DELIVERY_MEDIUM: "SMS",
                CODE_DELIVERY_DESTINATION: email.replace(/(.{2}).+(@.{2})/, "$1****$2"),
            };
            event.response.privateChallengeParameters = { answer: expectedOtp };            
            event.response.challengeMetadata = `MFA_CODE:${expectedOtp}:${failedAttempts}`;
        }
    } else {
        console.error("Unknown challenge type:", event.request.challengeName);
    }
        console.info("createAuthChallenge Final Response:", JSON.stringify(event.response));
    return  callback(null, event);
};

const emailTemplate = (mfaCode:any) => {
    return (`<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Varification Code</title>
        </head>
        <body style="margin: 0;
                padding: 0;
                font-family: Arial, sans-serif;
                display: flex;
                height: 100vh;
                width: 100vw;
                align-items: center;
                justify-content: center;
                padding: 1.5rem;
                ">
            <div style="width: 100%;
                    max-width: 600px;
                    border-radius: 1rem;
                    box-shadow: 0 0 10px #6e6e6e;
                    overflow: hidden;">
                <div style="
                background-size: cover !important;
                background-position: center !important;
                padding: 5rem 0;
                text-align: center;">
                    
                </div>
                <div style="text-align: center;">
                    <h1>Varification Code</h1>
                </div>
                <div style="padding: 1rem; text-align: center;">
                    <p>Welcome to our platform. To complete your Login process, please use the verification code provided below.</p>
                    <div style="margin-top: 20px;display: flex; justify-content: center;">
                        <div style="padding: 1rem;
                        border: 1px solid #ccc;
                        display: inline-block;
                        font-size: 1.5rem;
                        font-weight: bolder;">${mfaCode}</div>
                    </div>
                </div>
            </div>
        </body>
        </html>`)
}