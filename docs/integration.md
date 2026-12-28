# 酒店订房小程序如何接入房态接口？楼层选房图的房号和 ID 映射

房态接口按房源 ID 和营业日期返回状态，选房图按楼层显示房号。三楼 301 在接口里的 ID 可能是 79，提交时用 79，住客确认页写 301。格子下标只管排版，切个楼层就会变。

## 适配一份按天返回的房态

这里约定接口的 0 为空闲，1 为占用，2 为维修。接入时替换成自己系统的枚举。把代码保存到仓库根目录的 map.mjs 后运行 node map.mjs。

```js
import { unavailable } from './components/shoubian-pick/logic.js'
function adapt(row) {
  const meaning = {0:'free', 1:'busy', 2:'repair'}
  return {
    id: String(row.roomId), no: String(row.number),
    type: row.roomType, floor: Number(row.floor),
    quiet: row.nearLift === false, view: row.view,
    calendar: Object.fromEntries(row.days.map(d =>
      [d.date, meaning[d.code] || 'unknown']))
  }
}
const room = adapt({ roomId:79, number:'301', roomType:'king',
  floor:3, nearLift:false, view:'湖景', days:[
    {date:'2027-03-08',code:0},{date:'2027-03-09',code:2}
  ] })
const order = {type:'king',start:'2027-03-08',nights:2}
console.log(room.id, room.no, unavailable(order, room))
```

## 房态接口返回了房间，为什么选房图还是灰色？

这个例子里第二晚是维修。把日期删掉会变成房态待查。如果门店有两栋楼，房号相同也没关系，先向接口要全店唯一的房源 ID，再按楼栋和楼层组织画面。页面只拉当前楼层时，别拿这一层的结果去清理其他楼层的选择。

如果房间图没有出现，可从[门店住客服务入口](https://www.shoubianjiudian.com/doc/dan/guest-services-settings.html)核对选房开关，再查房态接口。
