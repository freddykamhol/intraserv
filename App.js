/* eslint-disable @typescript-eslint/no-require-imports */
const { createServer } = require("node:http");

process.env.NODE_ENV ??= "production";

const next = require("next");

const port = Number(process.env.PORT ?? 3000);
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare()
  .then(() => {
    createServer(handle).listen(port);
  })
  .catch((error) => {
    console.error("Next.js konnte nicht gestartet werden.", error);
    process.exitCode = 1;
  });
