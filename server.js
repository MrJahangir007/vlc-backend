const express = require('express');
const cors = require('cors');
const { spawn } = require('child_process');

const app = express();
app.use(cors());
app.use(express.json());

let currentProcess = null;
const PORT = process.env.PORT || 3000;
const STREAM_PORT = 8081;

// হেলথ চেক (Render-এর জন্য)
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

// চ্যানেল প্লে করার API
app.post('/play', async (req, res) => {
    const { url } = req.body;
    if (!url) {
        return res.status(400).json({ error: 'URL প্রদান করুন' });
    }

    console.log(`🎬 নতুন স্ট্রিম শুরু: ${url}`);

    // আগের VLC প্রসেস বন্ধ করুন
    if (currentProcess) {
        try {
            currentProcess.kill('SIGKILL');
        } catch(e) {}
        currentProcess = null;
    }

    // VLC কমান্ড (ট্রান্সকোড + HTTP স্ট্রিম)
    // Render-এর পরিবেশে VLC এর পাথ সাধারণত `/usr/bin/vlc`
    const vlcPath = 'vlc';
    const args = [
        '-I', 'dummy',
        '--no-video-title-show',
        '--network-caching', '2000',
        '--http-host', '0.0.0.0',
        '--http-port', STREAM_PORT,
        url,
        '--sout',
        `#transcode{vcodec=h264,acodec=mp4a,ab=128,channels=2,samplerate=44100}:standard{access=http,mux=ts,dst=0.0.0.0:${STREAM_PORT}/stream.ts}`,
        '--loop',
        '--no-audio' // অডিও চাইলে এই লাইন বাদ দিন
    ];

    console.log(`🔄 VLC চালানো হচ্ছে: ${vlcPath} ${args.join(' ')}`);

    currentProcess = spawn(vlcPath, args, {
        stdio: 'pipe'
    });

    currentProcess.stdout.on('data', (data) => {
        console.log(`[VLC stdout] ${data.toString()}`);
    });

    currentProcess.stderr.on('data', (data) => {
        console.log(`[VLC stderr] ${data.toString()}`);
    });

    currentProcess.on('close', (code) => {
        console.log(`⚠️ VLC প্রসেস বন্ধ (code ${code})`);
        currentProcess = null;
    });

    // VLC চালু হতে ৩ সেকেন্ড সময় দিন
    setTimeout(() => {
        // Render-এ অভ্যন্তরীণ হোস্টনেম ব্যবহার করুন
        const host = process.env.RENDER_INTERNAL_HOSTNAME || 'localhost';
        res.json({
            success: true,
            streamUrl: `http://${host}:${STREAM_PORT}/stream.ts`
        });
    }, 3000);
});

// স্ট্রিম বন্ধ করার API
app.post('/stop', (req, res) => {
    if (currentProcess) {
        try {
            currentProcess.kill('SIGKILL');
        } catch(e) {}
        currentProcess = null;
    }
    res.json({ success: true });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ VLC Proxy সার্ভার চালু হয়েছে: http://0.0.0.0:${PORT}`);
    console.log(`📡 ভিডিও স্ট্রিম পোর্ট: ${STREAM_PORT}`);
});