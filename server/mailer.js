'use strict';

const net = require('net');
const tls = require('tls');

/**
 * PlayTAFA 零依赖轻量 SMTP 发信模块（纯 Node.js net + tls）
 * 支持：
 * - 隐式 SSL/TLS（465 端口：QQ 邮箱、网易 163、腾讯企业邮、阿里云邮件推送、Gmail）
 * - STARTTLS（587 端口）
 * 无需安装 nodemailer 或任何第三方包，适合开箱即用的本地/云服务器部署。
 */

function encodeMimeHeader(str) {
  return '=?UTF-8?B?' + Buffer.from(String(str || ''), 'utf8').toString('base64') + '?=';
}

function wrapBase64(b64) {
  const out = [];
  for (let i = 0; i < b64.length; i += 76) {
    out.push(b64.slice(i, i + 76));
  }
  return out.join('\r\n');
}

function createLineReader(socket) {
  let buffer = '';
  const waiters = [];
  let closedErr = null;

  function flush() {
    while (waiters.length > 0) {
      const idx = buffer.indexOf('\r\n');
      if (idx === -1) break;
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const w = waiters.shift();
      w.resolve(line);
    }
  }

  function onData(chunk) {
    buffer += chunk.toString('utf8');
    flush();
  }
  function onError(err) {
    closedErr = err || new Error('SMTP 连接错误');
    while (waiters.length > 0) waiters.shift().reject(closedErr);
  }
  function onClose() {
    if (!closedErr) closedErr = new Error('SMTP 连接已提前关闭');
    while (waiters.length > 0) waiters.shift().reject(closedErr);
  }

  socket.on('data', onData);
  socket.on('error', onError);
  socket.on('close', onClose);

  return {
    detach() {
      socket.removeListener('data', onData);
      socket.removeListener('error', onError);
      socket.removeListener('close', onClose);
    },
    readLine(timeoutMs) {
      return new Promise((resolve, reject) => {
        if (closedErr) return reject(closedErr);
        const timer = setTimeout(() => {
          const i = waiters.findIndex((x) => x.resolve === wrappedResolve);
          if (i !== -1) waiters.splice(i, 1);
          reject(new Error('SMTP 服务器响应超时，请检查主机、端口或网络连通性'));
        }, timeoutMs || 15000);

        function wrappedResolve(line) {
          clearTimeout(timer);
          resolve(line);
        }
        function wrappedReject(err) {
          clearTimeout(timer);
          reject(err);
        }
        waiters.push({ resolve: wrappedResolve, reject: wrappedReject });
        flush();
      });
    },
    async readResponse(timeoutMs) {
      const lines = [];
      let code = 0;
      while (true) {
        const line = await this.readLine(timeoutMs);
        lines.push(line);
        const m = /^(\d{3})([ -])/.exec(line);
        if (m) {
          code = parseInt(m[1], 10);
          if (m[2] === ' ') break;
        } else {
          break;
        }
      }
      return { code, message: lines.join('\n') };
    }
  };
}

async function sendSmtpMail(smtpConfig, mail) {
  const host = String(smtpConfig.host || '').trim();
  const port = parseInt(smtpConfig.port || '465', 10) || 465;
  const secure = smtpConfig.secure !== undefined ? Boolean(smtpConfig.secure) : (port === 465);
  const user = String(smtpConfig.user || '').trim();
  const pass = String(smtpConfig.pass || '').trim();
  const to = String(mail.to || smtpConfig.toEmail || user).trim();
  const fromName = String(mail.fromName || 'PlayTAFA 官网').trim();
  const subject = String(mail.subject || 'PlayTAFA 新通知').trim();
  const text = String(mail.text || '').trim();

  if (!host || !user || !pass || !to) {
    throw new Error('SMTP 配置不完整（需填写服务器地址、发信邮箱、授权码和接收邮箱）');
  }

  let socket = await new Promise((resolve, reject) => {
    const opts = { host, port, servername: host };
    const s = secure
      ? tls.connect(opts, () => resolve(s))
      : net.connect({ host, port }, () => resolve(s));
    s.setTimeout(15000);
    s.once('timeout', () => {
      s.destroy();
      reject(new Error(`连接 SMTP 服务器 ${host}:${port} 超时`));
    });
    s.once('error', (err) => reject(new Error(`无法连接 SMTP 服务器 ${host}:${port}：${err.message}`)));
  });

  let reader = createLineReader(socket);

  async function cmd(line, expectedCodes) {
    if (line !== null) {
      socket.write(line + '\r\n');
    }
    const resp = await reader.readResponse(15000);
    if (expectedCodes && !expectedCodes.includes(resp.code)) {
      throw new Error(`SMTP 错误 (${resp.code})：${resp.message}`);
    }
    return resp;
  }

  try {
    await cmd(null, [220]);
    const ehlo = await cmd('EHLO playtafa.local', [250]);

    if (!secure && /STARTTLS/i.test(ehlo.message)) {
      await cmd('STARTTLS', [220]);
      reader.detach();
      socket = await new Promise((resolve, reject) => {
        const tlsSock = tls.connect({ socket, servername: host }, () => resolve(tlsSock));
        tlsSock.once('error', (err) => reject(new Error('STARTTLS 握手失败：' + err.message)));
      });
      reader = createLineReader(socket);
      await cmd('EHLO playtafa.local', [250]);
    }

    await cmd('AUTH LOGIN', [334]);
    await cmd(Buffer.from(user, 'utf8').toString('base64'), [334]);
    await cmd(Buffer.from(pass, 'utf8').toString('base64'), [235]);

    await cmd(`MAIL FROM:<${user}>`, [250]);
    await cmd(`RCPT TO:<${to}>`, [250, 251]);
    await cmd('DATA', [354]);

    const bodyB64 = wrapBase64(Buffer.from(text, 'utf8').toString('base64'));
    const rawMsg = [
      `From: ${encodeMimeHeader(fromName)} <${user}>`,
      `To: <${to}>`,
      `Subject: ${encodeMimeHeader(subject)}`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      bodyB64,
      '.'
    ].join('\r\n');

    await cmd(rawMsg, [250]);
    try { await cmd('QUIT', [221]); } catch (_) {}
    return { ok: true, to };
  } finally {
    try { socket.end(); } catch (_) {}
  }
}

module.exports = {
  sendSmtpMail
};
