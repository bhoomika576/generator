require("dotenv").config();
const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const { spawn } = require("child_process");
const path = require("path");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, "public")));

wss.on("connection", (ws) => {
  console.log("Terminal session opened");

  // Spawn the CLI process
  const proc = spawn("node", ["cli.js"], {
    cwd: __dirname,
    env: { ...process.env },
    stdio: ["pipe", "pipe", "pipe"],
  });

  // Send stdout to browser
  proc.stdout.on("data", (data) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "output", data: data.toString() }));
    }
  });

  // Send stderr to browser
  proc.stderr.on("data", (data) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "error", data: data.toString() }));
    }
  });

  // Handle process exit
  proc.on("close", (code) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "exit", data: `\r\nProcess exited (${code}). Refresh to restart.\r\n` }));
    }
  });

  // Receive input from browser → send to CLI stdin
  ws.on("message", (msg) => {
    try {
      const { type, data } = JSON.parse(msg);
      if (type === "input") {
        proc.stdin.write(data);
      }
    } catch (e) {}
  });

  // Kill process if browser disconnects
  ws.on("close", () => {
    proc.kill();
    console.log("Terminal session closed");
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
