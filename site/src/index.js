// 静的アセット配信の薄い入口。HTML の書き換えはしない。
// 404 と trailing slash は wrangler.jsonc の assets 設定に任せる。
export default {
  async fetch(request, env) {
    if (!env || !env.ASSETS || typeof env.ASSETS.fetch !== 'function') {
      return new Response('assets binding missing', { status: 500 });
    }
    return env.ASSETS.fetch(request);
  },
};
