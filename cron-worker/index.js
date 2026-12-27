// Worker منفصل ينادي متابعة التوصيل.
export default {
  async scheduled(event, env, context) {
    context.waitUntil(fetch(`${env.SITE_URL}/api/followup`, { method: 'POST', headers: { Authorization: `Bearer ${env.CRON_SECRET}` } }));
  },
};
