// Worker منفصل ينادي متابعة التوصيل.
export default {
  async scheduled(event, env, context) {
    context.waitUntil(fetch(`${env.SITE_URL}/api/followup`, { method: 'POST', headers: { Authorization: `Bearer ${env.CRON_SECRET}` } }));
    context.waitUntil(fetch(`${env.SITE_URL}/api/escrow`, { method: 'POST', body: JSON.stringify({ action: 'sweep' }), headers: { Authorization: `Bearer ${env.CRON_SECRET}` } }));
  },
};
