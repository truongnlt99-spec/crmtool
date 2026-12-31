/**
 * Test ham thuan Thung rac lead (web/thung-rac.js). KHONG cham Firebase.
 * Chay: npm run test:thung-rac
 */
const T = (await import('../web/thung-rac.js')) as any;

let pass = 0, fail = 0;
const check = (ten: string, dk: boolean, ct: unknown = '') => {
  if (dk) { pass++; console.log(`  OK   ${ten}`); }
  else { fail++; console.log(`  FAIL ${ten} ${JSON.stringify(ct)}`); }
};
const NGAY = 864e5, now = 1798710000000;
const lead = { id: 'L1', name: 'Dao Tran', stage: 'leadin', phone: undefined };
const lk = { status: 'lead', leadId: 'L1', name: 'Nhom' };

console.log('\n>> patchXoa');
{
  const p = T.patchXoa(lead, { c1: lk, c2: { status: 'lead', leadId: 'L2' }, c3: { status: 'ignored', leadId: null } }, { c1: { lastAt: 5 } }, now);
  check('cat lead + link + meta', p['thungRac/L1'].lead.name === 'Dao Tran' && p['thungRac/L1'].links.c1.leadId === 'L1' && p['thungRac/L1'].meta.c1.lastAt === 5, p);
  check('go link va meta cua dung hoi thoai do', p['links/c1'] === null && p['meta/c1'] === null && !('links/c2' in p) && !('links/c3' in p), p);
  check('khong xoa tin nhan', !Object.keys(p).some((k) => k.startsWith('msgs/')), p);
  check('khong con undefined (Firebase tu choi)', !('phone' in p['thungRac/L1'].lead));
}

console.log('\n>> patchKhoiPhuc');
{
  const muc = { xoaLuc: now, lead, links: { c1: lk, c2: lk }, meta: { c1: { lastAt: 5 } } };
  const r = T.patchKhoiPhuc('L1', muc, { c2: { status: 'lead', leadId: 'L9' } });
  check('gan lai hoi thoai con trong', r.patch['links/c1'].leadId === 'L1' && r.patch['meta/c1'].lastAt === 5, r);
  check('khong giat hoi thoai da gan lead khac', !('links/c2' in r.patch) && r.boQua === 1, r);
  check('bo khoi thung rac', r.patch['thungRac/L1'] === null);
  check('muc khong co chat (Firebase bo object rong)', T.patchKhoiPhuc('L1', { lead }, null).boQua === 0);
}

console.log('\n>> patchDon');
{
  const m = (ngay: number, ...c: string[]) => ({ xoaLuc: now - ngay * NGAY, lead, links: Object.fromEntries(c.map((x) => [x, lk])) });
  const p = T.patchDon({ cu: m(30, 'a', 'b', 'c'), moi: m(29.9, 'b', 'd') }, { c: { status: 'lead', leadId: 'L9' } }, now);
  check('xoa han muc du 30 ngay kem tin', p['thungRac/cu'] === null && p['msgs/a'] === null, p);
  check('giu muc chua du 30 ngay', !('thungRac/moi' in p) && !('msgs/d' in p), p);
  check('giu tin con nam o muc con han', !('msgs/b' in p), p);
  check('giu tin cua hoi thoai da gan lead khac', !('msgs/c' in p), p);
  check('muc thieu xoaLuc khong bi xoa', !Object.keys(T.patchDon({ x: { lead } }, null, now)).length);
  check('thung rac trong', !Object.keys(T.patchDon(null, null, now)).length);
}

console.log('\n>> veThungRac');
{
  const h = T.veThungRac({ L1: { xoaLuc: now - NGAY, lead: { name: '<img src=x>' }, links: { c1: lk } }, "x');alert(1)//": { xoaLuc: now, lead } }, now);
  check('escape ten', !h.includes('<img') && h.includes('&lt;img'), h);
  check('id la bi bo', !h.includes('alert(1)'));
  check('con 29 ngay + 1 hoi thoai', h.includes('còn 29 ngày') && h.includes('1 hội thoại Zalo'), h);
  check('trong', T.veThungRac(null, now).includes('trống'));
}

console.log(`\nKET QUA: ${pass} PASS / ${fail} FAIL`);
if (fail) process.exit(1);
