# R2 视图接口

session.status 是每次读取返回的快照。R1 字段保持。新增如下。

- `a.lean` 为带碰撞的探头距离，米，正右负左，范围 ±0.46。镜头和弹道起点请直接使用 `camera.position.set(a.eyeX,a.eyeY,a.eyeZ)`。等价于 `p.x + a.lean*Math.cos(p.yaw), p.h, p.z - a.lean*Math.sin(p.yaw)`。探头下沉已经算在 p.h 中。建议绕镜头本地 Z 轴倾斜 `-.22*a.lean` 弧度。 
- `camera.rotation.order='YXZ'`，`camera.rotation.set(p.pitch,p.yaw,roll)`。**真实后坐、呼吸、受击跳动已写入 p.pitch / p.yaw，实时衰减**。请在世界相机上只叠加 roll，镜头位置不再偏置，屏幕中心采样不变。记录仪和步伐可通过手模、roll、FOV 等表达。
- `a.close` 为近墙收枪量，0–1。建议枪模朝自己收回 Z、压低 Y，枪口向下旋转，近距时系统会自动压低 a.aim。由射线检测决定，没有近墙开火禁令，遮挡直接截断弹道。
- `a.run` 为实际疾跑强度，0–1，开火会停止疾跑。`a.steady` 为举镜屏息强度，0–1，`a.breath` 为剩余气力。可降低手部晃动。`a.low` 为蹲姿进度，0–1。
- `a.load`、`a.switching` 保持从 1 到 0 的剩余比例。S-6 逐发装填，每发一轮 a.load，其他武器 60% 动作进度插匣，100% 上膛。`a.cycle` 为射击后枪机回位进度（剩余 1 到 0）。`a.kick`、`a.flash` 保持原单位。
- `settings.res` 新增 2（超高清 200%），原有 0.65、0.84、1、1.4。请渲染端确保高倍率可实际生效。
- `effect('spark', data)` 保留 x,y,z,body，增加 nx,ny,nz 为接触面法线（非物体时为零）、ox,oy,oz 为射线起点。敌方 `effect('tracer', enemy)` 保留。所有 UI 由 game.js 管理。
