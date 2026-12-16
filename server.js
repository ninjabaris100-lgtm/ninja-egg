import express from "express";
import http from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from "tiktok-live-connector";
import fs from "node:fs";
import path from "node:path";

const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT || 3000);
const TIKTOK_USERNAME = String(process.env.TIKTOK_USERNAME || "ninjaboxx").replace(/^@/, "");
const ROOT = process.cwd();

app.get("/health", (_req, res) => res.json({ ok: true, service: "ninjabox-yasakli-dugme", tiktokConnected }));
app.get("/api/videos", (_req, res) => {
  const files = fs.existsSync(ROOT) ? fs.readdirSync(ROOT) : [];
  const yasakli = files.filter(f => /^yasakli_\d+\.mp4$/i.test(f)).sort((a,b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  const dilekdile = files.filter(f => /^dilekdile_\d+\.mp4$/i.test(f)).sort((a,b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  res.json({
    waiting: fs.existsSync(path.join(ROOT, "bekleme.mp4")),
    music: fs.existsSync(path.join(ROOT, "bekleme.mp3")),
    yasakli,
    dilekdile
  });
});
app.use(express.static(ROOT, { extensions: ["html"] }));

const wss = new WebSocketServer({ server });
const clients = new Set();
let tiktokConnection = null;
let tiktokConnected = false;
let reconnectTimer = null;
const recentGiftEventIds = new Map();
const DEDUPE_WINDOW_MS = 120000;

function broadcast(payload) {
  const message = JSON.stringify(payload);
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      try { client.send(message); } catch (error) { console.error("WS send:", error.message); }
    }
  }
}
wss.on("connection", socket => {
  clients.add(socket);
  socket.send(JSON.stringify({ type: "status", tiktokConnected }));
  socket.on("close", () => clients.delete(socket));
  socket.on("error", () => clients.delete(socket));
});
function cleanOldIds() {
  const now = Date.now();
  for (const [id, time] of recentGiftEventIds) if (now - time > DEDUPE_WINDOW_MS) recentGiftEventIds.delete(id);
}
function scheduleReconnect() {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => { reconnectTimer = null; connectTikTok(); }, 10000);
}
function connectTikTok() {
  console.log(`TikTok LIVE bağlantısı deneniyor: @${TIKTOK_USERNAME}`);
  tiktokConnection = new TikTokLiveConnection(TIKTOK_USERNAME, {
    processInitialData: false,
    fetchRoomInfoOnConnect: true
  });
  tiktokConnection.on(ControlEvent.CONNECTED, state => {
    tiktokConnected = true;
    console.log("TIKTOK LIVE BAĞLANDI. Room ID:", state.roomId);
    broadcast({ type: "status", tiktokConnected: true });
  });
  tiktokConnection.on(ControlEvent.DISCONNECTED, () => {
    tiktokConnected = false;
    console.log("TikTok LIVE bağlantısı kesildi.");
    broadcast({ type: "status", tiktokConnected: false });
    scheduleReconnect();
  });
  tiktokConnection.on(ControlEvent.ERROR, error => console.error("TikTok hatası:", error?.message || error));
  tiktokConnection.on(WebcastEvent.GIFT, data => {
    const username = data.user?.displayId || data.user?.uniqueId || data.user?.nickname || "izleyici";
    const nickname = data.user?.nickname || username;
    const details = data.giftDetails || data.gift || data.extendedGiftInfo || {};
    const giftName = String(details.giftName || details.name || details.gift_name ||
      data.giftName || data.gift_name || data.extendedGiftInfo?.giftName || "Bilinmeyen hediye").trim();
    const giftId = data.giftId ?? details.giftId ?? details.id ?? null;
    const diamondCount = Number(details.diamondCount ?? details.diamond_count ?? data.diamondCount ?? data.diamond_count ?? 0);
    const repeatCount = Math.max(1, Number(data.repeatCount || 1));
    const giftType = Number(data.giftDetails?.giftType ?? data.gift?.type ?? data.giftType ?? 0);
    const repeatEnd = data.repeatEnd;
    const eventId = data.common?.msgId || data.common?.messageId || data.msgId || data.eventId || data.logId || null;
    cleanOldIds();
    if (eventId && recentGiftEventIds.has(String(eventId))) return;
    if (eventId) recentGiftEventIds.set(String(eventId), Date.now());

    if (giftType === 1 && repeatEnd !== true && repeatEnd !== 1) return;
    const coinAmount = Math.max(0, Math.round(diamondCount * repeatCount));
    console.log("GIFT:", username, giftName, "birim:", diamondCount, "adet:", repeatCount, "toplam:", coinAmount);
    broadcast({ type: "gift", username, nickname, giftName, giftId, diamondCount, repeatCount, coinAmount, eventId: eventId ? String(eventId) : null });
  });
  tiktokConnection.connect().catch(error => {
    tiktokConnected = false;
    console.error("TikTok bağlantısı kurulamadı:", error?.message || error);
    broadcast({ type: "status", tiktokConnected: false });
    scheduleReconnect();
  });
}
server.listen(PORT, () => {
  console.log(`NINJABOX – SAKIN CİNİ UYANDIRMA sunucusu ${PORT} portunda çalışıyor.`);
  console.log(`TikTok hesabı: @${TIKTOK_USERNAME}`);
  connectTikTok();
});
process.on("SIGTERM", () => {
  clearTimeout(reconnectTimer);
  try { tiktokConnection?.disconnect(); } catch {}
  server.close(() => process.exit(0));
});
