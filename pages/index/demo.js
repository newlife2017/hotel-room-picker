import king from '../../static/king.jpg'
import { dates, today, shift } from '../../components/shoubian-pick/days.js'
export function makeDemo() {
  const start = shift(today()),
    days = dates(start, 2)
  const rooms = []
  for (const floor of [3, 4, 5]) {
    for (let i = 1; i <= 8; i++) {
      const no = String(floor * 100 + i)
      const calendar = Object.fromEntries(days.map((day) => [day, 'free']))
      if (['303', '405', '508'].includes(no)) calendar[days[0]] = 'repair'
      if (['302', '306', '408', '504'].includes(no)) calendar[days[1]] = 'busy'
      if (['401', '503'].includes(no)) calendar[days[0]] = 'hold'
      rooms.push({
        id: 'east-' + no,
        no,
        floor,
        type: 'king',
        view: i <= 4 ? '湖景' : '庭院',
        quiet: [1, 4, 5, 8].includes(i),
        calendar,
      })
    }
  }
  return {
    pic: king,
    name: '沐光大床房',
    hotel: '栖湖山居 · 东楼',
    order: { id: 'R7008', state: 'paid', enabled: true, type: 'king', start, nights: 2, qty: 1 },
    rooms,
  }
}
