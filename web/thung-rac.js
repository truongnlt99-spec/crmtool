// Logic thuần của Thùng rác lead (window.ThungRac). Test: test/thung-rac.test.ts.
// Dữ liệu: <zaloRoot>/thungRac/<leadId> = { xoaLuc, lead, links: {convId: link}, meta: {convId: meta} }.
// Đặt trong nhánh zalo để không phình crmData (app nghe trọn nhánh đó) và không phải sửa Security Rules.
// Tin nhắn nằm nguyên ở msgs/<convId>, chỉ gỡ links + meta; hết hạn mới xoá tin.
import { esc, ID_HOP_LE } from './ho-so-ai.js';

export const SO_NGAY_GIU = 30;
const NGAY = 864e5;

/** Lệnh ghi (tính từ zaloRoot) khi chuyển lead vào thùng rác. */
export function patchXoa(lead, links, meta, now){
  const muc = { xoaLuc: now, lead, links: {}, meta: {} };
  const patch = {};
  for (const [c, l] of Object.entries(links || {})){
    if (!l || l.status !== 'lead' || l.leadId !== lead.id) continue;
    muc.links[c] = l;
    if (meta && meta[c]) muc.meta[c] = meta[c];
    patch['links/' + c] = null;
    patch['meta/' + c] = null;
  }
  // JSON khứ hồi: Firebase từ chối giá trị undefined
  patch['thungRac/' + lead.id] = JSON.parse(JSON.stringify(muc));
  return patch;
}

/** Lệnh ghi khi khôi phục. Hội thoại đã được gắn lại chỗ khác trong lúc chờ thì để yên. */
export function patchKhoiPhuc(id, muc, links){
  const patch = { ['thungRac/' + id]: null };
  let boQua = 0;
  for (const [c, l] of Object.entries(muc.links || {})){
    if (links && links[c]){ if (links[c].leadId !== id) boQua++; continue; }
    patch['links/' + c] = l;
    if (muc.meta && muc.meta[c]) patch['meta/' + c] = muc.meta[c];
  }
  return { patch, boQua };
}

/** Lệnh dọn mục quá hạn. Tin chỉ bị xoá khi hội thoại không còn gắn đâu và không nằm ở mục còn hạn. */
export function patchDon(thungRac, links, now){
  const patch = {}, hetHan = [], conGiu = new Set();
  for (const [id, m] of Object.entries(thungRac || {})){
    if (m && m.xoaLuc && now - m.xoaLuc >= SO_NGAY_GIU * NGAY) hetHan.push([id, m]);
    else Object.keys((m && m.links) || {}).forEach(c => conGiu.add(c));
  }
  for (const [id, m] of hetHan){
    patch['thungRac/' + id] = null;
    for (const c of Object.keys(m.links || {})){
      if (!(links && links[c]) && !conGiu.has(c)) patch['msgs/' + c] = null;
    }
  }
  return patch;
}

export function veThungRac(thungRac, now){
  const ds = Object.entries(thungRac || {})
    .filter(([id, m]) => ID_HOP_LE.test(id) && m && m.lead)
    .sort((a, b) => (b[1].xoaLuc || 0) - (a[1].xoaLuc || 0));
  if (!ds.length) return '<div class="list-empty">Thùng rác trống.</div>';
  return ds.map(([id, m]) => {
    const con = Math.max(0, Math.ceil(SO_NGAY_GIU - (now - m.xoaLuc) / NGAY));
    const luc = new Date(m.xoaLuc).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
    const chat = Object.keys(m.links || {}).length;
    return `
    <div class="list-item" style="cursor:default">
      <div>
        <div class="list-item-name">${esc(m.lead.name || 'Không tên')}</div>
        <div class="list-item-sub">Xoá lúc ${esc(luc)} · còn ${con} ngày${chat ? ` · ${chat} hội thoại Zalo` : ''}</div>
      </div>
      <button type="button" class="btn btn-secondary" onclick="khoiPhucLead('${id}', this)">Khôi phục</button>
    </div>`;
  }).join('');
}
