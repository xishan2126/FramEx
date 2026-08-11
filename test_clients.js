import { exec } from 'child_process';

function run(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, { timeout: 15000 }, (err, stdout, stderr) => {
      if (err) reject(err);
      else resolve(stdout);
    });
  });
}

async function test() {
  const clients = ['ios', 'android_creator', 'web_creator', 'mweb', 'tv_embedded', 'android', 'web'];
  const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  
  for (const c of clients) {
    try {
      const cmd = `yt-dlp --extractor-args "youtube:player_client=${c}" --no-check-certificates --geo-bypass -g "${url}"`;
      console.log('Testing client:', c);
      const res = await run(cmd);
      console.log('SUCCESS:', c, res.slice(0, 60));
    } catch(e) {
      console.log('FAILED:', c, e.message.slice(0, 80));
    }
  }
}

test();
