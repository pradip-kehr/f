import { SESClient, GetTemplateCommand } from "@aws-sdk/client-ses";
const ses = new SESClient({ region: process.env.AWS_REGION });

async function getEmailTemplate(templateName:any) {
    try{
        let getTemplateParams = {
            TemplateName:templateName
        }
        const getResult = await ses.send(new GetTemplateCommand(getTemplateParams));
        console.info('getEmailTemplate When Trigger ===>' , getResult);                
        return getResult.Template;
    }catch(error){
        console.error('Error in getEmailTemplate ===>' , error);
        return ""
    }    
}
export {getEmailTemplate}
