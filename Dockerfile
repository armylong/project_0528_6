FROM node:20-bookworm

WORKDIR /app

ENV NODE_ENV=development
ENV PORT=3000
ENV HOST=0.0.0.0
ENV DATABASE_URL=file:/app/app.db
ENV NEXT_TELEMETRY_DISABLED=1

RUN for i in 1 2 3 4 5; do apt-get update && apt-get install -y --no-install-recommends -o Acquire::Retries=5 git curl && rm -rf /var/lib/apt/lists/* && break; sleep 5; done

COPY repo/ ./

WORKDIR /app/.
RUN if [ -f prisma/schema.prisma ]; then sed -i 's/provider = "postgresql"/provider = "sqlite"/' prisma/schema.prisma && sed -i -E 's/@db\.[A-Za-z0-9_]+(\([^)]*\))?//g' prisma/schema.prisma; fi
RUN for i in 1 2 3 4 5; do npm install --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000 && break; sleep 5; done
RUN npx prisma generate || true
RUN npm run build || true

WORKDIR /app
RUN git config --global init.defaultBranch main && git config --global user.email docker@example.com && git config --global user.name Docker && git init && git add -A && git commit -m initial-baseline

EXPOSE 3000

CMD ["bash", "-lc", "cd /app/. && (npx prisma db push || true) && (npx prisma db seed || true) && if npm run | grep -q 'start:dev'; then exec npm run start:dev -- --host 0.0.0.0; elif npm run | grep -q 'dev'; then exec npm run dev -- -H 0.0.0.0; else exec npm start; fi"]
