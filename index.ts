import makeWASocket, { DisconnectReason, useMultiFileAuthState } from "baileys";
import P from 'pino'
import QRCode from 'qrcode'
import { SignalCli } from "signal-sdk";
import { Boom } from '@hapi/boom';

const HELP_NEEDED_GROUP_ID = "120363420711674336@g.us";
const TECH_SUPPORT_GROUP_ID = "120363428487875742@g.us";
const GENERAL_CHAT_GROUP_ID = "120363422100727953@g.us";

const { state, saveCreds } = await useMultiFileAuthState("auth_info_baileys");
export let sock = makeWASocket({
    auth: state,
    shouldSyncHistoryMessage: () => false,
    logger: P({ level: 'warn' })
})
export const signal = new SignalCli("");

await signal.connect();

sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
        console.log(await QRCode.toString(qr, { type: 'terminal' }))
    }

    if (connection === 'close' && (lastDisconnect?.error as Boom)?.output?.statusCode === DisconnectReason.restartRequired) {
        sock = makeWASocket({
            auth: state,
            shouldSyncHistoryMessage: () => false,
            logger: P({ level: 'warn' })
        });
    }
})

sock.ev.on("connection.update", (update) => {
    console.log(update);
});

signal.on("message", (message) => {
    if (message.envelope.dataMessage?.message) {
        if (message.envelope.dataMessage.message.startsWith("Hilfe gesucht")) {
            sock.sendMessage(HELP_NEEDED_GROUP_ID, { text: `*Nachricht von Signal*\n*Von*: ${message.envelope.sourceName}\n${message.envelope.dataMessage.message}` });
        }
        else if (message.envelope.dataMessage.message.startsWith("Technikfrage")) {
            sock.sendMessage(TECH_SUPPORT_GROUP_ID, { text: `*Nachricht von Signal*\n*Von*: ${message.envelope.sourceName}\n${message.envelope.dataMessage.message}` });
        }
        else {
            sock.sendMessage(GENERAL_CHAT_GROUP_ID, { text: `*Nachricht von Signal*\n*Von*: ${message.envelope.sourceName}\n${message.envelope.dataMessage.message}` });
        }
    }
});

sock.ev.on('messages.upsert', async (m) => {
    const response = await fetch('https://cataas.com/cat');
    const buffer = await response.arrayBuffer();

    m.messages.forEach(async (message) => {
        if (!message.key.fromMe && message.message?.conversation === 'cat') {
            await sock.sendMessage(message.key.remoteJid!, { image: Buffer.from(buffer), caption: 'Here is a cat for you!' })
        }
    });
});

