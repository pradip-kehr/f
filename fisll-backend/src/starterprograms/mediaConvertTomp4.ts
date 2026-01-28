import { MediaConvertClient, CreateJobCommand,GetJobCommand, OutputGroupType } from "@aws-sdk/client-mediaconvert";
export async function createMp4ToMp4Job(inputS3:string,outputS3:string, endpoint:string | undefined,role:string) {
  const client = new MediaConvertClient({
    region: process.env.AWS_REGION!,
    // endpoint: endpoint,
  });
  console.info("MediaConvert endpoint: ", endpoint);
  console.info("MediaConvert role: ", role);
  console.info("MediaConvert inputS3: ", inputS3);
  console.info("MediaConvert outputS3: ", outputS3);

  const params:any = {
    Role: role, // IAM role with MediaConvert + S3 permissions
    Settings: {
      Inputs: [
        {
            FileInput: inputS3,
            AudioSelectors: {
                "Audio Selector 1": {
                    DefaultSelection: "DEFAULT",
                },
            },
        },
      ],
      OutputGroups: [
        {
          Name: "File Group",
          OutputGroupSettings: {
            Type: OutputGroupType.FILE_GROUP_SETTINGS,
            FileGroupSettings: {
              Destination: outputS3,
              SegmentLength: 3,
              MinSegmentLength: 0,
            },
          },
          Outputs: [
            {
              ContainerSettings: { 
                Container: "MP4",
                Mp4Settings: {},
               },
              VideoDescription: {
                CodecSettings: {
                  Codec: "H_264",
                  H264Settings: {
                    MaxBitrate: 2097152,
                    RateControlMode: "QVBR",
                    SceneChangeDetect: "TRANSITION_DETECTION",
                    FramerateControl: "SPECIFIED",   // enforce constant frame rate
                    FramerateNumerator: 30,
                    FramerateDenominator: 1,
                  },
                },
              },
              AudioDescriptions: [
                {
                  CodecSettings: {
                    Codec: "AAC",
                    AacSettings: {
                      Bitrate: 96000,
                      CodingMode: "CODING_MODE_2_0",
                      SampleRate: 48000,
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },    
  };

  try {
    const command = new CreateJobCommand(params);
    const response = await client.send(command);
    console.info("MediaConvert MP4 job created:", response?.Job?.Id);
    const getJobCommand = new GetJobCommand({
      Id: response?.Job?.Id,
    });
    const getJobResponse = await client.send(getJobCommand);    
    return response;
  } catch (err) {
    console.error("Error creating MediaConvert job:", err);
    throw err;
  }
}
