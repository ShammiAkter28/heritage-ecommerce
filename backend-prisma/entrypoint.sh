#!/bin/sh
set -e

echo "Syncing Prisma schema to PostgreSQL..."
npx prisma db push --skip-generate

echo "Seeding initial heritage & agro catalog..."
node prisma/seed.js

echo "Starting SHAMMII'S ARCHIVE Prisma API server..."
exec node src/server.js
