FROM node:22-alpine

WORKDIR /app

# Prisma requires openssl on Alpine Linux
RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm install --omit=dev

COPY prisma ./prisma
RUN DATABASE_URL="postgresql://heritage:heritage123@db:5432/heritage_ecom?schema=public" npx prisma generate

COPY src ./src
COPY entrypoint.sh ./entrypoint.sh
RUN sed -i 's/\r$//' ./entrypoint.sh && chmod +x ./entrypoint.sh

EXPOSE 4000

ENTRYPOINT ["./entrypoint.sh"]
