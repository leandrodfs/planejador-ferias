FROM denoland/deno:alpine-2.9.8

WORKDIR /app
COPY deno.json deno.lock* ./
COPY main.ts ./
COPY src ./src
COPY public ./public

RUN deno cache main.ts

EXPOSE 8080
ENV PORT=8080

CMD ["run", "--allow-net", "--allow-read", "--allow-write", "--allow-env", "main.ts"]
