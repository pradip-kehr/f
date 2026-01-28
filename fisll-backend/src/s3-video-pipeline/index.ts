/**
 * 
 * THIS FILE IS FOR TESTING PURPOSE ONLY
 */

// import { MediaConvertClient, CreateJobCommand } from "@aws-sdk/client-mediaconvert";

// export const handler: any = async (event: any) => {
//   try {
//     const record = event.Records[0].s3;
//     const inputBucket = record.bucket.name;
//     const inputKey = decodeURIComponent(record.object.key.replace(/\+/g, " "));
//     const outputBucket = process.env.OUTPUT_BUCKET!;
//     const role = process.env.MEDIA_CONVERT_ROLE_ARN!;

//     // ❗ Recreate client with correct endpoint and region
//     const mediaconvert = new MediaConvertClient({
//       region: process.env.AWS_REGION!,
//     });

//     console.log(`Started MediaConvert job`);

//     await mediaconvert.send(new CreateJobCommand({
//         Role: role,
//         Settings: {
//           OutputGroups: [
//             {
//               OutputGroupSettings: {
//                 Type: "HLS_GROUP_SETTINGS",
//                 HlsGroupSettings: {
//                   Destination: `s3://${outputBucket}/${inputKey.split(".")[0]
//                     }/`,
//                   SegmentLength: 5,
//                   MinSegmentLength: 0,
//                 },
//               },
//               Outputs: [
//                 {
//                   NameModifier: "_720p",
//                   ContainerSettings: {
//                     Container: "M3U8",
//                   },
//                   VideoDescription: {
//                     Width: 1280,
//                     Height: 720,
//                     CodecSettings: {
//                       Codec: "H_264",
//                       H264Settings: {
//                         Bitrate: 1200000,
//                         RateControlMode: "CBR",
//                       },
//                     },
//                   },
//                   AudioDescriptions: [
//                     {
//                       AudioSourceName: 'Audio Selector 1',
//                       CodecSettings: {
//                         Codec: "AAC",
//                         AacSettings: {
//                           Bitrate: 96000,
//                           CodingMode: "CODING_MODE_2_0", // stereo
//                           SampleRate: 48000,
//                         },
//                       },
//                     },
//                   ],
//                 },
//                 {
//                   NameModifier: "_240p",
//                   ContainerSettings: {
//                     Container: "M3U8",
//                   },
//                   VideoDescription: {
//                     Width: 426,
//                     Height: 240,
//                     CodecSettings: {
//                       Codec: "H_264",
//                       H264Settings: {
//                         Bitrate: 400000,
//                         RateControlMode: "CBR",
//                       },
//                     },
//                   },
//                   AudioDescriptions: [
//                     {
//                       AudioSourceName: 'Audio Selector 1',
//                       CodecSettings: {
//                         Codec: "AAC",
//                         AacSettings: {
//                           Bitrate: 64000, // lower audio bitrate for 240p
//                           CodingMode: "CODING_MODE_2_0",
//                           SampleRate: 48000,
//                         },
//                       },
//                     },
//                   ],
//                 },
//               ],
//             },
//           ],
//           Inputs: [
//             {
//               FileInput: `s3://${inputBucket}/${inputKey}`,
//               AudioSelectors: {
//                 "Audio Selector 1": {
//                   DefaultSelection: "DEFAULT",
//                 },
//               },
//             },
//           ],
//         },
//       }));

//     console.log(
//       `MediaConvert job created for ${inputKey} in bucket ${inputBucket}, outputting to ${outputBucket}`
//     );
//     return;
//   } catch (error) {
//     console.error("Error in handler:", error);
//     return;
//   }
// };
