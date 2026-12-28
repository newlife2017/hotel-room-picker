import test from 'node:test'
import assert from 'node:assert/strict'
import * as lib from '../components/shoubian-pick/logic.js'
const o = { qty: 1, type: 'king', state: 'paid', enabled: true, start: '2027-01-31', nights: 2 }
const room = {
  id: 'N-301',
  type: 'king',
  no: '301',
  calendar: { '2027-01-31': 'free', '2027-02-01': 'free', '2027-02-02': 'busy' },
}
test('离店日被占不拦截', () => assert.equal(lib.validate(o, [room], ['N-301']).ok, true))
test('缺房态与次夜维修均不放行', () => {
  assert.match(lib.unavailable(o, { ...room, calendar: {} }), /待查/)
  assert.match(
    lib.unavailable(o, { ...room, calendar: { ...room.calendar, '2027-02-01': 'repair' } }),
    /维修中/
  )
})
test('两间房禁止重复选择同一间', () =>
  assert.equal(lib.validate({ ...o, qty: 2 }, [room], [room.id, room.id]).ok, false))
test('未付款、前台已排和房型不符都不能提交', () => {
  for (const patch of [
    { state: 'unpaid' },
    { state: 'allocated' },
    { type: 'other' },
    { enabled: false },
  ])
    assert.equal(lib.validate({ ...o, ...patch }, [room], [room.id]).ok, false)
})
