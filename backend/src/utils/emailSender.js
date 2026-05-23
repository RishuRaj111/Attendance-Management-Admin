'use strict';

const net = require('net');
const tls = require('tls');

const readResponse = (socket) =>
  new Promise((resolve, reject) => {
    let buffer = '';
    const onData = (chunk) => {
      buffer += chunk.toString('utf8');
      if (/\r?\n\d{3} /.test(buffer) || /354 /.test(buffer) || /250 /.test(buffer) || /235 /.test(buffer)) {
        socket.off('data', onData);
        resolve(buffer);
      }
    };
    socket.on('data', onData);
    socket.on('error', reject);
  });

const sendCommand = async (socket, command, expectedPrefixes = ['250', '220', '235', '354']) => {
  if (command) {
    socket.write(`${command}\r\n`);
  }
  const response = await readResponse(socket);
  const ok = expectedPrefixes.some((prefix) => response.includes(`${prefix} `) || response.startsWith(prefix));
  if (!ok) {
    throw new Error(`SMTP failed: ${response.trim()}`);
  }
  return response;
};

const base64Lines = (str) => Buffer.from(str, 'utf8').toString('base64').match(/.{1,76}/g) || [];

const buildMimeMessage = ({ from, to, subject, text, attachmentName, attachmentPath, attachmentBuffer }) => {
  const boundary = `----codex-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const attachment = attachmentBuffer || require('fs').readFileSync(attachmentPath);
  const attachmentBase64 = attachment.toString('base64').match(/.{1,76}/g) || [];

  return [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="utf-8"',
    'Content-Transfer-Encoding: 7bit',
    '',
    text,
    '',
    `--${boundary}`,
    `Content-Type: application/pdf; name="${attachmentName}"`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${attachmentName}"`,
    '',
    ...attachmentBase64,
    '',
    `--${boundary}--`,
    '',
  ].join('\r\n');
};

const sendEmail = async ({ to, subject, text, attachmentName, attachmentPath }) => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;
  const secure = String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';

  if (!host || !from) {
    throw new Error('SMTP is not configured');
  }

  const socket = secure
    ? tls.connect({ host, port, servername: host })
    : net.connect({ host, port });

  await new Promise((resolve, reject) => {
    socket.once('error', reject);
    socket.once('connect', resolve);
    socket.once('secureConnect', resolve);
  });

  await readResponse(socket);
  await sendCommand(socket, `EHLO ${process.env.SMTP_EHLO || 'localhost'}`, ['250']);

  if (user && pass) {
    await sendCommand(socket, 'AUTH LOGIN', ['334']);
    await sendCommand(socket, Buffer.from(user, 'utf8').toString('base64'), ['334']);
    await sendCommand(socket, Buffer.from(pass, 'utf8').toString('base64'), ['235']);
  }

  await sendCommand(socket, `MAIL FROM:<${from}>`, ['250']);
  await sendCommand(socket, `RCPT TO:<${to}>`, ['250', '251']);
  await sendCommand(socket, 'DATA', ['354']);

  const message = buildMimeMessage({
    from,
    to,
    subject,
    text,
    attachmentName,
    attachmentPath,
  });

  socket.write(`${message}\r\n.\r\n`);
  await readResponse(socket);
  await sendCommand(socket, 'QUIT', ['221']);
  socket.end();

  return true;
};

module.exports = {
  sendEmail,
};
