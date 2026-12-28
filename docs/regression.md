# 酒店小程序自助选房测试，如何只补选被占用的房间？

只移除被占用的那一间，保留还可用的房号。模拟住客在酒店小程序里选了 301 和 404，提交前 301 被占，第一次确认应失败。补选 304 后，要核对最后返回的是 404 和 304，光看总数是两间还不够。

## 用同一笔订单重放两次

在仓库根目录保存为 retry.mjs，运行 node retry.mjs。两层楼都只保留这次要用到的房间，取消了楼层切换的界面依赖。

```js
import assert from 'node:assert/strict'
import { unavailable, validate } from './components/shoubian-pick/logic.js'
const start = '2027-05-01'
const order = { id:'O8', enabled:true, state:'paid', type:'king',
  start, nights:1, qty:2 }
const rooms = ['301','404','304'].map(no => ({
  id:'N-'+no, type:'king', no, calendar:{[start]:'free'}
}))
const ids = ['N-301','N-404']
assert.equal(validate(order, rooms, ids).ok, true)
rooms[0].calendar[start] = 'busy'
assert.match(validate(order, rooms, ids).reason, /301/)
const keep = ids.filter(id =>
  !unavailable(order, rooms.find(r => r.id === id)))
assert.deepEqual(keep, ['N-404'])
const next = validate(order, rooms, keep.concat('N-304'))
assert.deepEqual(next.roomIds, ['N-404','N-304'])
console.log(next.numbers)
```

## 房源下架后，旧房号还能提交吗？

把标记 busy 的一行换成 rooms.shift()，同时把第一个失败断言改成检查 ok 为 false。旧房源在新列表中消失，也得让住客补选。前端只是在保留住客的选择，真正分房要在服务端校验全部房号后一起提交。

测试前可按[手边酒店住客服务设置](https://www.shoubianjiudian.com/doc/dan/guest-services-settings.html)核对哪些订单能进入选房图。
