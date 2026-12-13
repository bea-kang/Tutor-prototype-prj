// 공유 상태 API: 백오피스와 고객 화면이 같은 데이터를 읽고 쓴다.
// GET  /api/state?since=버전  최신 버전과 데이터(버전이 같으면 데이터 생략)
// POST /api/state {base, data}  base가 서버 버전과 같을 때만 저장, 다르면 최신 데이터를 돌려준다(conflict)
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const K_DATA = 'mw:timedeal:state', K_VER = 'mw:timedeal:ver';
const MAX = 900 * 1024;
const CAS = "local v = tonumber(redis.call('GET', KEYS[2]) or '0') " +
  "if v ~= tonumber(ARGV[1]) then return {0, v} end " +
  "v = v + 1 redis.call('SET', KEYS[1], ARGV[2]) redis.call('SET', KEYS[2], v) return {1, v}";

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
async function current() {
  const [v, d] = await redis(['MGET', K_VER, K_DATA]);
  return { ver: Number(v || 0), data: d ? JSON.parse(d) : null };
}
function valid(d) {
  return d && typeof d === 'object' && d.v === 1 && d.beauty && d.fashion && Array.isArray(d.beauty.deals) && Array.isArray(d.fashion.deals) && d.clock && d.rules;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(200).json({ enabled: false });
  try {
    if (req.method === 'GET') {
      const since = Number(req.query && req.query.since);
      if (since > 0) {
        const v = Number((await redis(['GET', K_VER])) || 0);
        if (v === since) return res.status(200).json({ enabled: true, ver: v });
      }
      return res.status(200).json({ enabled: true, ...(await current()) });
    }
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') body = JSON.parse(body);
      const base = Number(body && body.base), data = body && body.data;
      if (!Number.isInteger(base) || base < 0 || !valid(data)) return res.status(400).json({ error: 'invalid state' });
      const raw = JSON.stringify(data);
      if (raw.length > MAX) return res.status(413).json({ error: 'state too large' });
      const [ok, ver] = await redis(['EVAL', CAS, '2', K_DATA, K_VER, String(base), raw]);
      if (ok === 1) return res.status(200).json({ ok: true, ver });
      return res.status(200).json({ conflict: true, ...(await current()) });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
};
