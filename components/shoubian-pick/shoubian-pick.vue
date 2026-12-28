<template>
  <view class="sb picker">
    <view class="top between">
      <view>
        <view class="cap accent">ROOM PICKER</view>
        <view class="headline">选一个喜欢的房间</view>
      </view>
      <button class="link choose-order" @click="settings = !settings">
        {{ settings ? '收起' : '换订单' }}
        <text>⌄</text>
      </button>
    </view>
    <view class="inset">
      <view class="card order">
        <image :src="model.pic" alt="预订房型" class="photo" mode="aspectFill" />
        <view class="col">
          <view class="order-name">{{ model.name }} × {{ order.qty }}</view>
          <view class="small-gap">
            {{ md(order.start) }} — {{ md(end) }} · {{ order.nights }} 晚
          </view>
          <view class="faint order-hotel">{{ model.hotel }}</view>
        </view>
      </view>
      <view class="card gap" v-if="settings">
        <view class="sub">模拟另一笔订单</view>
        <view class="chips small-gap">
          <button
            class="chip"
            v-for="(t, i) in scenarios"
            :key="t"
            :class="{ on: mode === i }"
            @click="changeOrder(i)"
          >
            {{ t }}
          </button>
        </view>
      </view>
      <view v-if="block" class="warn gap">{{ block }}</view>
      <view class="card gap map" v-else>
        <view class="between">
          <text class="hd">东楼房间图</text>
          <view class="legend row">
            <view class="row">
              <view class="key"></view>
              可选
            </view>
            <view class="row">
              <view class="key chosen"></view>
              已选
            </view>
            <view class="row">
              <view class="key taken"></view>
              不可选
            </view>
          </view>
        </view>
        <view class="tabs gap">
          <button
            class="tab"
            v-for="f in floors"
            :key="f"
            :class="{ on: floor === f }"
            @click="switchFloor(f)"
          >
            {{ f }} 楼
            <text class="faint">{{ counts[f] }} 间</text>
          </button>
        </view>
        <view class="plan">
          <view class="north">
            <view class="stripe"></view>
            朝湖 · 观景侧
            <view class="stripe"></view>
          </view>
          <view v-for="(row, index) in layout" :key="index">
            <view v-if="index === 1" class="passage">
              <text>楼梯</text>
              <view class="path"></view>
              <view class="lift">↑↓ 电梯</view>
              <view class="path"></view>
              <text>楼梯</text>
            </view>
            <view class="room-row">
              <button
                v-for="r in row"
                :key="r.id"
                class="cell"
                :aria-disabled="finished"
                :class="{
                  taken: !!r.reason,
                  chosen: r.chosen,
                  dim: quiet && !r.quiet && !r.chosen && !r.reason,
                }"
                @click="pick(r)"
                :aria-label="r.no + ' ' + r.status"
              >
                <view class="num">{{ r.no }}</view>
                <view class="hint">{{ r.status }}</view>
              </button>
            </view>
          </view>
          <view class="south">朝南 · 庭院侧</view>
        </view>
        <view v-if="!finished" class="between desk">
          <button class="link" @click="quiet = !quiet">
            <view class="checkbox" :class="{ marked: quiet }">{{ quiet ? '✓' : '' }}</view>
            突出远离电梯的房间
          </button>
          <button class="link" @click="recommend">帮我选</button>
        </view>
        <view v-if="message" class="warn gap">{{ message }}</view>
        <view v-else class="note">已按全部住宿日期查房。点灰色房间可查看原因。</view>
      </view>
      <view v-if="!block" class="card gap">
        <view v-if="finished" class="done">已确认 {{ numbers }} 房 · 模拟选房成功</view>
        <view v-else>
          <view class="between">
            <text class="sub">已选房间 {{ selected.length }} / {{ order.qty }}</text>
            <button class="link" v-if="selected.length" @click="simulate">模拟刚被占用</button>
          </view>
          <view v-if="selected.length" class="chips">
            <button v-for="r in chosen" :key="r.id" class="chip on" @click="remove(r.id)">
              {{ r.no }} · {{ r.view }} ×
            </button>
          </view>
          <view v-else class="hd small-gap">请从楼层图点选房号</view>
          <button
            class="primary full gap"
            :disabled="selected.length !== order.qty"
            @click="confirm"
          >
            确认选房{{ selected.length === order.qty ? ' · ' + numbers : '' }}
          </button>
        </view>
        <button class="link gap" v-if="finished" @click="changeOrder(mode)">重新选房</button>
      </view>
    </view>
  </view>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { gate, unavailable, validate } from './logic.js'
import { shift, md } from './days.js'
const props = defineProps({ model: { type: Object, required: true } })
const emit = defineEmits(['change', 'confirm'])
const settings = ref(false),
  mode = ref(0),
  floor = ref(0),
  rooms = ref([]),
  quiet = ref(false),
  message = ref(''),
  selected = ref([]),
  finished = ref(false)
const scenarios = ['原订单', '订两间', '待付款', '前台已排']
const order = computed(() => {
  const base = props.model.order
  return {
    ...base,
    qty: mode.value === 1 ? 2 : base.qty,
    state: mode.value === 2 ? 'unpaid' : mode.value === 3 ? 'allocated' : base.state,
  }
})
const end = computed(() => shift(order.value.start, order.value.nights))
const block = computed(() => gate(order.value))
const floors = computed(() => [...new Set(rooms.value.map((r) => r.floor))])
const chosen = computed(() =>
  selected.value.map((id) => rooms.value.find((r) => r.id === id)).filter(Boolean)
)
const numbers = computed(() => chosen.value.map((r) => r.no).join('、'))
const counts = computed(() => {
  const result = {}
  for (const f of floors.value)
    result[f] = rooms.value.filter((r) => r.floor === f && !unavailable(order.value, r)).length
  return result
})
const layout = computed(() => {
  const cells = rooms.value
    .filter((r) => r.floor === floor.value)
    .map((r) => {
      const reason = unavailable(order.value, r),
        chosen = selected.value.includes(r.id)
      return {
        ...r,
        reason,
        chosen,
        status: reason ? reason.slice(-3) : chosen ? '已选 ✓' : r.quiet ? '静区' : '可选',
      }
    })
  return [cells.slice(0, 4), cells.slice(4)]
})
function changeOrder(i) {
  mode.value = i
  selected.value = []
  message.value = ''
  finished.value = false
  settings.value = false
  rooms.value = props.model.rooms.map((r) => ({ ...r, calendar: { ...r.calendar } }))
  floor.value = floors.value[0]
}
watch(
  () => props.model,
  () => {
    quiet.value = false
    changeOrder(0)
  },
  { immediate: true }
)
function notify() {
  emit('change', { roomIds: [...selected.value], orderId: order.value.id })
}
function switchFloor(f) {
  floor.value = f
  message.value = ''
}
function remove(id) {
  selected.value = selected.value.filter((i) => i !== id)
  message.value = ''
  notify()
}
function pick(r) {
  if (finished.value) return
  if (r.reason) {
    message.value = r.no + ' 房 · ' + r.reason
    return
  }
  if (selected.value.includes(r.id)) return remove(r.id)
  if (order.value.qty === 1) selected.value = []
  if (selected.value.length >= order.value.qty) {
    message.value = '已选够房间，点已选房号可取消。'
    return
  }
  selected.value.push(r.id)
  message.value = ''
  notify()
}
function recommend() {
  if (finished.value) return
  const valid = rooms.value.filter(
    (r) => r.floor === floor.value && !unavailable(order.value, r) && (!quiet.value || r.quiet)
  )
  const others = chosen.value.filter((r) => r.floor !== floor.value)
  const ids = others
    .concat(valid)
    .slice(0, order.value.qty)
    .map((r) => r.id)
  selected.value = ids
  message.value = ids.length < order.value.qty ? '本层符合条件的房间不够，试试其他楼层。' : ''
  notify()
}
function simulate() {
  const r = chosen.value[0]
  if (!r || finished.value) return
  r.calendar[order.value.start] = 'busy'
  verify()
}
function verify() {
  const result = validate(order.value, rooms.value, selected.value)
  if (!result.ok) {
    selected.value = chosen.value.filter((r) => !unavailable(order.value, r)).map((r) => r.id)
    message.value = result.reason + '，请重新选择。'
    notify()
  }
  return result
}
function confirm() {
  if (finished.value) return
  const value = verify()
  if (!value.ok) return
  finished.value = true
  message.value = ''
  emit('confirm', value)
}
</script>
<style scoped>
@import './base.css';
.sb .top {
  padding-top: calc(18px + env(safe-area-inset-top));
}
.sb .order {
  display: flex;
  align-items: center;
  gap: 14px;
  overflow: hidden;
  position: relative;
  background: linear-gradient(112deg, #203678, #436bdd);
  color: white;
  padding: 13px;
}
.order:after {
  content: '';
  position: absolute;
  width: 130px;
  height: 130px;
  border: 1px solid #fff2;
  box-shadow:
    0 0 0 14px #ffffff0b,
    0 0 0 28px #ffffff09;
  border-radius: 50%;
  right: -59px;
  bottom: -55px;
}
.sb .photo {
  border-radius: 11px;
  width: 90px;
  height: 75px;
}
.order-name {
  font-size: 17px;
  font-weight: 680;
}
.order-hotel {
  font-size: 12px;
}
.sb .legend,
.sb .legend .row {
  font-size: 11px;
  color: #5f6d80;
  gap: 4px;
}
.sb .legend {
  gap: 9px;
}
.key {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: #ebf2ff;
  border: 1px solid #9bb5f3;
}
.sb .map .tab .faint {
  font-size: 11px;
  font-weight: 400;
  margin-left: 3px;
}
.plan {
  background: linear-gradient(180deg, #e5f4ff 0%, #f6faff 16%, #f7f9fc 84%, #eff6eb 100%);
  border: 1px solid #e3edf5;
  border-radius: 14px;
  padding: 9px 9px 8px;
  margin: 14px 0 7px;
}
.north,
.south {
  display: flex;
  justify-content: center;
  gap: 9px;
  align-items: center;
  font-size: 11px;
  letter-spacing: 2px;
  color: #407495;
  margin-bottom: 8px;
}
.south {
  color: #5a7856;
  margin: 8px 0 0;
}
.stripe {
  width: 30px;
  height: 4px;
  border: 1px solid #6db8dc70;
  border-width: 1px 0;
}
.room-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
}
.sb .cell {
  border-radius: 10px;
  border: 1px solid #b0c7f5;
  min-height: 63px;
  padding: 8px 1px;
  background: #edf3ff;
  line-height: 1.35;
  color: #294da0;
}
.cell .num {
  font-size: 19px;
  font-weight: 660;
}
.hint {
  font-size: 11px;
  margin-top: 3px;
}
.sb .chosen {
  background: linear-gradient(140deg, #3468de, #284499);
  color: white;
  border-color: #3057b8;
  box-shadow: 0 4px 10px #2846ba23;
}
.sb .taken {
  color: #76818d;
  background: repeating-linear-gradient(-45deg, #edf0f4, #edf0f4 5px, #e5eaf0 5px, #e5eaf0 6px);
  border-color: #dce1e9;
}
.sb .dim {
  opacity: 0.55;
}
.passage {
  display: flex;
  padding: 10px 1px;
  gap: 10px;
  align-items: center;
  color: #778492;
  font-size: 11px;
}
.path {
  flex: 1;
  border-top: 1px dashed #becbdb;
}
.lift {
  font-size: 12px;
  padding: 3px 9px;
  background: #e4eaf2;
  color: #4d6179;
  border-radius: 5px;
}
.checkbox {
  height: 15px;
  width: 15px;
  border: 1px solid #a8b8cd;
  background: #fff;
  border-radius: 5px;
  margin-right: 6px;
  font-size: 11px;
}
.marked {
  background: var(--accent);
  color: white;
  border-color: var(--accent);
}
@media (max-width: 355px) {
  .sb .headline {
    font-size: 21px;
  }
  .sb .legend {
    gap: 5px;
  }
  .sb .legend,
  .sb .legend .row {
    font-size: 10px;
  }
  .room-row {
    gap: 5px;
  }
  .sb .photo {
    width: 73px;
  }
  .sb .cell {
    min-height: 56px;
  }
  .order-name {
    font-size: 15px;
  }
}
</style>
