// // import { sendEmail } from "../pushNotification/email";
// import { getEmailTemplate } from "./emailTemplate";

// const AWS = require('aws-sdk');
// const ses = new AWS.SES();

// exports.handler = async (event: any, context: any, callback: any) => {
//   console.log("CUSTOM MY CODE",event );
//   switch (event.triggerSource) {
//     case "CustomMessage_ForgotPassword":
//       try {
//         const env = process.env.ENVIROMENT;
//         const templateName = env + "-userVerificationTemplate";
//         const templateData = await getEmailTemplate(templateName);
//         let eventResponse = { ...event };
//         eventResponse.response.smsMessage = templateData.TextPart;
//         eventResponse.response.emailMessage = templateData.HtmlPart;
//         eventResponse.response.emailSubject = templateData.SubjectPart;
//         return eventResponse;
//       } catch (error) {
//         console.log("CustomMessage_ForgotPassword ERROR", error);
//         return callback(error, event);
//       }
//     case "CustomMessage_AdminCreateUser":
//       try {
//         const env = process.env.ENVIROMENT;
//         const templateName = env + "-userInvitationTemplate";
//         const templateData = await getEmailTemplate(templateName);
//         let eventResponse = { ...event };
//         eventResponse.response.smsMessage = templateData.TextPart;
//         eventResponse.response.emailMessage = templateData.HtmlPart;
//         eventResponse.response.emailSubject = templateData.SubjectPart;
//         return eventResponse;
//       } catch (error) {
//         console.log("CustomMessage_AdminCreateUser ERROR", error);
//         return callback(error, event);
//       }
//     case "CustomMessage_Authentication":
//       try {


//         // const customCode = Math.floor(100000 + Math.random() * 900000);;

//         // // Extract the user's email address
//         // const emailAddress = event.request.userAttributes.email;

//         // // Customize the email message
//         // event.response.emailSubject = "Your OTP Code";
//         // event.response.emailMessage = `Your authentication code is ${customCode}.`;

        
//         // const cognito = new AWS.CognitoIdentityServiceProvider();
//         // const requestuser = {
//         //     UserPoolId: process.env.USER_POOL,
//         //     Username: event.userName,
//         //     UserAttributes: [
//         //         {
//         //             Name: "custom:temp_code",
//         //             Value: customCode.toString(),
//         //         }
//         //     ]
//         // }
//         //     await cognito.adminUpdateUserAttributes(requestuser).promise();

        
    
//         // // Prepare the SES email parameters
//         // const params = {
//         //     Destination: {
//         //         ToAddresses: [emailAddress],
//         //     },
//         //     Message: {
//         //         Body: {
//         //             Text: {
//         //                 Data: event.response.emailMessage,
//         //             },
//         //         },
//         //         Subject: {
//         //             Data: event.response.emailSubject,
//         //         },
//         //     },
//         //     Source: "info@ciisystems.io", // Replace with your SES verified email
//         // };
    
//         //     // Send the email using SES
//         //     await ses.sendEmail(params).promise();
   

//         // const request = {
//         //   email: [event.request.userAttributes.email],
//         //   title: `Ciis Systems`,
//         //   body_title: `Ciis Systems Login Code`,
//         //   body_text: `Your one time code is {####}`,
//         // };
//         // await sendEmail(request);
        
        
//         return event;
//       } catch (error) {
//         console.log("CustomMessage_Authentication ERROR", process.env.OTP_TABLE, error);
//         return callback(error, event);
//       }
//     default:
//       return event;
//   }
// };
