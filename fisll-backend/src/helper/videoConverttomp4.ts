import { spawn } from 'child_process';
import { tmpdir } from 'os';
import { join } from 'path';
import { S3Client } from '@aws-sdk/client-s3';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { pipeline } from 'stream/promises';
import { createWriteStream } from 'fs';

export async function convertVideoToMP4(bucket: string, inputKey: string) {
    const s3 = new S3Client();
    try {                           
        const inputPath = join(tmpdir(), "input.mov");
        const outputPath = join(tmpdir(), "output.mp4");
      
        // download file
        const obj = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: inputKey }));
        await pipeline(obj.Body as any, createWriteStream(inputPath));
      
        // run ffmpeg
        await runFfmpeg(inputPath, outputPath);

        return { status: "ok" };
        
    }catch(e){
        console.error("convertVideoToMP4 Error : ", e);
        return { status: "error" };
    }
}

function runFfmpeg(input: string, output: string) {
    return new Promise<void>((resolve, reject) => {
      const ff = spawn("/opt/bin/ffmpeg", [
        "-y",
        "-i", input,
        "-c:v", "libx264",
        "-c:a", "aac",
        output,
      ]);
      ff.stderr.on("data", d => console.info("ffmpeg:", d.toString()));
      ff.on("close", code => code === 0 ? resolve() : reject(new Error("ffmpeg failed")));
    });
  }
        
