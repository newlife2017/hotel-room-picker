import { dates, md } from './days.js'

export function gate(order) {
  if (!order.enabled) return '门店未开放自助选房'
  if (order.state !== 'paid')
    return order.state === 'allocated' ? '前台已排房，请查看订单' : '付清房费后可选房'
  if (!Number.isInteger(order.qty) || order.qty < 1 || !dates(order.start, order.nights).length)
    return '请核对订单间数与日期'
  return ''
}
export function unavailable(order, room) {
  if (!room || order.type !== room.type) return '房型不匹配'
  const days = dates(order.start, order.nights)
  if (!days.length) return '日期待查'
  for (const day of days) {
    const status = room.calendar?.[day]
    if (status !== 'free') {
      const msg =
        { busy: '已占用', repair: '维修中', hold: '已保留', off: '已停用' }[status] || '房态待查'
      return md(day) + msg
    }
  }
  return ''
}
// 以完整房源 ID 识别房间，不能只存当前楼层的位置索引。
export function validate(order, rooms, selected) {
  const block = gate(order)
  if (block) return { ok: false, reason: block }
  if (
    !Array.isArray(selected) ||
    selected.length !== order.qty ||
    new Set(selected).size !== order.qty
  )
    return { ok: false, reason: '需选 ' + order.qty + ' 间不同的房间' }
  const chosen = selected.map((id) => rooms.find((r) => r.id === id))
  for (const r of chosen) {
    const reason = unavailable(order, r)
    if (reason) return { ok: false, reason: (r ? r.no + ' 房 · ' : '') + reason }
  }
  return { ok: true, orderId: order.id, roomIds: [...selected], numbers: chosen.map((r) => r.no) }
}
