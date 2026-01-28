import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
const ses = new SESClient({ region: process.env.AWS_REGION! });

exports.handler = async (event: any, context: any, callback: any) => {
  const session = event.request.session || [];
  const currentSession = session ? session.length - 1 : 0;

  const maxAttempts = 3;
  let failedAttempts = 0;
  if (session?.length > 0) {
    failedAttempts = session?.filter(
      (s: any) => s.challengeName === "CUSTOM_CHALLENGE" && !s.challengeResult
    ).length;
  }

  if (event.triggerSource === "DefineAuthChallenge_Authentication") {
    if (session.length === 0) {
      event.response = {
        challengeName: "CUSTOM_CHALLENGE",
        failAuthentication: false,
        issueTokens: false,
      };
    } else {
      if (session[currentSession].challengeName === "CUSTOM_CHALLENGE") {
        if (session[currentSession].challengeResult === true) {
          event.response.issueTokens = true;
          event.response.failAuthentication = false;
        } else {
          // Only parse if challengeMetadata exists and is a string
          let metaData;
          if (
            session[currentSession].challengeMetadata &&
            typeof session[currentSession].challengeMetadata === "string"
          ) {
            try {
              metaData = JSON.parse(session[currentSession].challengeMetadata);
            } catch (e) {
              console.error("Failed to parse challengeMetadata:", e);
              metaData = {}; // fallback if parsing fails
            }
          } else {
            metaData = {};
          }

          const attempts = metaData.attempts || 0;

          if (attempts < 3) {
            event.response = {
              challengeName: "CUSTOM_CHALLENGE",
              failAuthentication: false,
              issueTokens: false,
            };
          } else {
            event.response.issueTokens = false;
            event.response.failAuthentication = true;
          }
        }
      }
    }

    if (
      event.request.session.length == 1 &&
      event.request.session[0].challengeName == "SRP_A"
    ) {
      event.response.issueTokens = false;
      event.response.failAuthentication = false;
      event.response.challengeName = "PASSWORD_VERIFIER";
    } else if (
      event.request.session.length == 2 &&
      event.request.session[1].challengeName == "PASSWORD_VERIFIER" &&
      event.request.session[1].challengeResult == true
    ) {
      if (
        event.request.userAttributes["custom:enable_mfa"] &&
        event.request.userAttributes["custom:enable_mfa"] == "true"
      ) {
        event.response.issueTokens = false;
        event.response.failAuthentication = false;
        event.response.challengeName = "CUSTOM_CHALLENGE";
      } else {
        event.response.issueTokens = true;
        event.response.failAuthentication = false;
      }
    }
  }

  if (event.triggerSource === "CreateAuthChallenge_Authentication") {
    if (event.request.challengeName === "CUSTOM_CHALLENGE") {
      const email = event.request.userAttributes.email;
      const code = Math.floor(1e5 + Math.random() * 9e5).toString();

      const params = {
        Destination: { ToAddresses: [email] },
        Message: {
          Body: {
            Html: {
              Data: `<!DOCTYPE html>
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
                <div style="background-image: url('https://dev.ciisystems.io/assets/images/bg2.png');
                background-size: cover !important;
                background-position: center !important;
                padding: 5rem 0;
                text-align: center;">
                    <img style="width:90% !important;" src="https://dev.ciisystems.io/assets/images/logo.png" alt="Company Logo" />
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
                        font-weight: bolder;">${code}</div>
                    </div>
                </div>
                <div style="background-color: #f0f0f0;
                padding: 10px;
                text-align: center;">
                    <p>Contact us at app.ciisystems.io | Follow us on social media</p>
                </div>
            </div>
        </body>
        </html>`,
            },
          },
          Subject: { Data: "Your Verification Code" },
        },
        Source: "info@ciisystems.io",
      };

      try {
        if (
          !event.request.session.some(
            (s: any) =>
              s.challengeName === "CUSTOM_CHALLENGE" && !s.challengeResult
          )
        ) {
          await ses.send(new SendEmailCommand(params));
          event.response.publicChallengeParameters = { email };
          event.response.privateChallengeParameters = { code };
          event.response.challengeMetadata = `CODE-${code}`;
        } else {
          const firstData = event.request.session.find((s: any) => s.challengeName === "CUSTOM_CHALLENGE");
          event.response.publicChallengeParameters = { email };
          event.response.privateChallengeParameters = { code: firstData?.challengeMetadata?.split("-")?.[1] };
          event.response.challengeMetadata = `CODE-${firstData?.challengeMetadata?.split("-")?.[1]}`;
        }
      } catch (error) {
        console.error("CreateAuthChallenge_Authentication++++++++++++", error);
      }
    }
  }
  if (event.triggerSource === "VerifyAuthChallengeResponse_Authentication") {
    const expectedCode = event.request.privateChallengeParameters.code;
    if (event.request.challengeAnswer === expectedCode) {
      event.response.answerCorrect = true;
    } else {
      event.response.answerCorrect = false;
    }
  }
  console.info("CUSTOM RESp==> ", event, event.request.session);
  callback(null, event);
};
