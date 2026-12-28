# 酒店小程序自助选房与跨楼层多选 · uni-app Vue 3 组件源码

[手边酒店](https://www.shoubianjiudian.com/)提供的独立前端示例。按楼层和朝向选房，跨层保留选择，失效房号可以单独补选。

[在线演示](https://www.shoubianjiudian.com/tool/hotel-room-picker/)

| 楼层图 | 跨层两间 | 选房结果 |
|:---:|:---:|:---:|
| ![楼层图](docs/01.jpg) | ![跨层两间](docs/02.jpg) | ![选房结果](docs/03.jpg) |

## 先试一个场景

用 HBuilderX 打开解压后包含 `manifest.json` 和 `pages.json` 的目录，选择运行到浏览器。页面底部可重置，也可展开「查看事件」读最近五次回传。示例无需配置账号或接口。

1. 先点 302 看占用日期，再选 301，试试「模拟刚被占用」。
2. 切换到「订两间」，在三楼选 301，四楼选 404。两个房号会一起出现在确认区。
3. 再模拟占用，保留 404，回三楼补选 304。确认后查看两间房的编号。

付款状态、是否已排房和连续空闲是三道独立条件。房间图只展示可用状态，示例不会写入真实房态。

## 接到已有项目

已有 uni-app Vue 3 页面可复制整个 `components/shoubian-pick/`。用下方代码试跑时，再从示例工程复制 `pages/index/demo.js` 和 `static/` 里的配图，保持相对路径。把这段放进 `pages/index/index.vue`。

```vue
<template>
  <shoubian-pick :model="model" @change="logChange" @confirm="receive" />
</template>
<script setup>
import ShoubianPick from '@/components/shoubian-pick/shoubian-pick.vue'
import { makeDemo } from './demo.js'

const model = makeDemo()
function logChange(value) { console.log('change', value) }
function receive(value) { console.log('confirm', value) }
</script>
```

- `model` 必传。order 包含订单号、入住日、晚数、应选间数、已付状态和房型。rooms 逐间提供唯一 id、no、floor、view、quiet 和 calendar。示例每层 8 间，按每行 4 间的两排布局绘制。
- `change` 用于观察订单号和当前已选房间 ID。
- `confirm` 返回 orderId、roomIds 和方便展示的 numbers。接口应重新检查房态和订单归属，最终占用以服务端为准。

示例订单 `state` 可用 `paid`、`unpaid` 和 `allocated`。`calendar` 的值包括 `free`、`busy`、`repair`、`hold` 和 `off`。只有 `free` 可选。用同一房型和唯一房间 ID 组织数据，先按楼层和房号排好。

需要切换门店或刷新数据时，传入新的完整对象。示例页用 `key` 重建组件来重置临时状态。

## 复现与测试

在仓库根目录用 Node.js 20 或更新版本运行 `npm test`。测试直接调用本地规则函数，不依赖网络，也不用安装测试框架。

- [酒店小程序自助选房测试，如何只补选被占用的房间？](docs/regression.md)
- [酒店订房小程序如何接入房态接口？楼层选房图的房号和 ID 映射](docs/integration.md)
- [住客自助选房入口](https://www.shoubianjiudian.com/doc/dan/guest-services-settings.html)

已在 uni-app Vue 3 编译器 5.34 下构建，H5 实测通过，微信小程序完成编译。未做微信真机或生产接口联调。

## 许可

独立组件与示例代码按 [MIT](LICENSE) 许可提供。截图来自本地示例，酒店名称、图片、房态和订单用于演示。请用自己的图片和业务数据接入。这里没有商业系统后台或真实交易服务。
