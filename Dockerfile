# Node.js Alpine ইমেজ (হালকা)
FROM node:18-alpine

# VLC ইনস্টল করুন
RUN apk add --no-cache vlc

# ওয়ার্কিং ডিরেক্টরি
WORKDIR /app

# package.json কপি ও ডিপেন্ডেন্সি ইনস্টল
COPY package*.json ./
RUN npm install --production

# বাকি ফাইল কপি
COPY . .

# পোর্ট খোলা
EXPOSE 3000 8081

# সার্ভার চালু
CMD ["node", "server.js"]
