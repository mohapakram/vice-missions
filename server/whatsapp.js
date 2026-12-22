import { readFile } from 'node:fs/promises';

const API = 'https://graph.facebook.com/v27.0';

/** Use the local Hermes bridge. It can rotate its token when it restarts. */
export function bridgeSender(tokenFile) {
  async function post(path, body, timeout) {
    const token = (await readFile(tokenFile, 'utf8')).trim();
    if (!token) throw new Error('Missing WhatsApp bridge token');
    const res = await fetch(`http://127.0.0.1:8900/${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) throw new Error(`WhatsApp bridge ${path} failed (${res.status})`);
    return res.json();
  }

  return async (phone, code) => {
    const { exists, jid } = await post('exists', { phone: phone.slice(1) }, 15_000);
    if (!exists || !/^\d+@s\.whatsapp\.net$/.test(jid)) throw new Error('WhatsApp number unavailable');
    const result = await post('send', {
      chatId: jid,
      message: `Your Vice Missions sign-in code is ${code}. It expires in 5 minutes. Never share this code.`,
    }, 40_000);
    if (!result.success || !result.messageId) throw new Error('WhatsApp did not confirm sending the code');
  };
}

/**
 * Sends login codes through Meta's WhatsApp Cloud API. To use another provider, write a
 * function with the same shape, (phone, code) => Promise, and pass it in from index.js.
 * WhatsApp only allows codes in an approved "authentication" template; the README has the steps.
 */
export function whatsappSender({ token, phoneNumberId, template, language }) {
  return async function sendCode(phone, code) {
    const value = [{ type: 'text', text: code }];
    const res = await fetch(`${API}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phone.slice(1), // digits only, without the +
        type: 'template',
        template: {
          name: template,
          language: { code: language },
          // The template needs the code twice: once in the text, once for its copy button.
          components: [
            { type: 'body', parameters: value },
            { type: 'button', sub_type: 'url', index: '0', parameters: value },
          ],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({}));
      throw new Error(`WhatsApp refused the message (${res.status}): ${error?.message ?? 'no details'}`);
    }
  };
}

/** For development: shows the code in the terminal instead of sending it. */
export async function terminalSender(phone, code) {
  console.log(`Login code for ${phone}: ${code}`);
}
