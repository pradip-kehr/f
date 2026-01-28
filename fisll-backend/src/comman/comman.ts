
const emailTemplates = {
    userInvitationTemplate: `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Registration Confirmation</title>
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
            <div style="background-image: url('https://app.ieqmax.io/assets/images/bg2.png');
            background-size: cover !important;
            background-position: center !important;
            padding: 5rem 0;
            text-align: center;">
                <img style="width:90% !important;" src="https://app.ieqmax.io/assets/images/logo.png" alt="Company Logo" />
            </div>
            <div style="padding: 0rem 2rem 2rem 2rem; text-align: center;">
            <!--BodyStart-->
                <h1>Registration Confirmation</h1>
                <p>Your are successfully registered with IeqMax!</p>
                <p>To complete your registration, Please use your username as {username} and your temporary password is mention below.
                </p> 
            <!--BodyEnd-->               
            </div>
            <div style="padding: 0rem 0rem 1rem 0rem;display: flex; justify-content: center;">                                          
                <div style="padding: 1rem;
                border: 1px solid #ccc;
                display: inline-block;
                font-size: 1.5rem;
                font-weight: bolder;">{####}</div>
            </div>
            <div style="background-color: #f0f0f0;
            padding: 10px;
            text-align: center;">
                <p>Contact us at app.ieqmax.io | Follow us on social media</p>
            </div>
        </div>
    </body>
    </html>`,
    userVerificationTemplate: `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset Password Code</title>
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
            <div style="background-image: url('https://app.ieqmax.io/assets/images/bg2.png');
            background-size: cover !important;
            background-position: center !important;
            padding: 5rem 0;
            text-align: center;">
                <img style="width:90% !important;" src="https://app.ieqmax.io/assets/images/logo.png" alt="Company Logo" />
            </div>
            <div style="padding: 0rem 2rem 2rem 2rem; text-align: center;">
            <!--BodyStart-->
                <h1>Reset Password Code</h1> 
                <p>Welcome to our platform. To complete your reset new Password, please use the verification code provided below.</p>                
            <!--BodyEnd-->
            </div>
            <div style="padding: 0rem 0rem 1rem 0rem; margin-top: 0px;display: flex; justify-content: center;">                                          
                <div style="padding: 1rem;
                border: 1px solid #ccc;
                display: inline-block;
                font-size: 1.5rem;
                font-weight: bolder;">{####}</div>
            </div>
            <div style="background-color: #f0f0f0;
            padding: 10px;
            text-align: center;">
                <p>Contact us at app.ieqmax.io | Follow us on social media</p>
            </div>
        </div>
    </body>        
    </html>
`,
    header: `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Registration Confirmation</title>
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
    <div style="background-image: url('https://app.ieqmax.io/assets/images/bg2.png');
    background-size: cover !important;
    background-position: center !important;
    padding: 5rem 0;
    text-align: center;">
        <img style="width:90% !important;" src="https://app.ieqmax.io/assets/images/logo.png" alt="Company Logo" />
    </div>
        <div style="padding: 0rem 2rem 2rem 2rem; text-align: center;">`,
    body: "",
    footer: `</div>
            <div style="background-color: #f0f0f0;
            padding: 10px;
            text-align: center;">
                <p>Contact us at app.ieqmax.io | Follow us on social media</p>
            </div>
        </div>
        </body>        
    </html>`,
}
export default emailTemplates

export const removeExtension = (filename: string): string => {
    const dotIndex = filename?.lastIndexOf('.');
    if (dotIndex === -1) return filename;
    return filename?.substring(0, dotIndex);
};
