# Railway · Fly.io 등 컨테이너 호스팅용
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production DB_PATH=/data/proofofai.db PORT=3000
EXPOSE 3000
# /data 에 영구 볼륨을 붙여 주세요 (DB·보고서·녹화 영상)
CMD ["node", "src/server.js"]
