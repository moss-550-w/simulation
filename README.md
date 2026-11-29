# 单级直齿圆柱齿轮减速器 3D 设计仿真平台

面向《机械设计基础》课程的纯前端参数化设计教学平台。输入工况、齿轮与材料参数，实时完成 GB/T 3480 简化强度校核，并通过 Three.js 整机 3D 装配与装配流水线数字孪生展示结构、运动与制造过程。

本系统采用教学简化模型，不是有限元分析或精确仿真软件；3D 为结构与运动示意，非 CAD 精确工程图。

## 在线访问

[https://moss-550-w.github.io/simulation/](https://moss-550-w.github.io/simulation/)

## 功能特性

- 工况/齿轮/材料三组参数实时计算：输入功率、转速、传动比、齿数、齿宽系数、使用系数、工作寿命、精度等级、材料。
- GB/T 3480 简化设计：12 步数值代入过程（转矩、齿数、许用应力、分度圆直径、模数、几何尺寸、载荷系数、重合度、接触/弯曲校核、轴径、轴承）。
- 强度校核：齿面接触安全系数 SH、齿根弯曲安全系数 SF₁/SF₂、重合度 εα 仪表与合格/勉强/不合格结论。
- Three.js 整机 3D：渐开线齿廓 ExtrudeGeometry、两根轴、轴承、半透明箱体，齿轮按实际传动比联动旋转，OrbitControls 缩放旋转。
- 3D 装配流水线数字孪生：7 工位（上料→齿轮装配→轴系装配→箱体合盖→跑合试验→喷漆→检测出厂）、传送带自动流转、工位状态灯、在制模型联动当前设计参数。
- 参数敏感性分析：σH 随 φd 变化的趋势曲线。
- 平键连接校核子模块：预填减速器轴径与转矩，独立完成轴-毂-键校核。
- 纯静态部署，无后端、无数据库、无运行时网络请求。

## 技术栈

- Vue 3 + `<script setup lang="ts">`
- TypeScript strict
- Vite
- Three.js
- Vitest
- 原生 CSS

## 本地运行

建议使用 Node.js 20.19+。

```bash
npm install
npm run dev
```

开发服务器启动后，根据终端提示打开本地地址，默认通常为 `http://localhost:5173`。

## 质量检查与构建

```bash
npm run test:run
npm run typecheck
npm run build
npm run preview
```

## 目录结构

```text
src/
├── domain/
│   ├── gear/          # 齿轮设计纯函数（GB/T 3480 简化）
│   ├── assembly/     # 装配流水线节拍与状态机纯函数
│   └── ...           # 平键子模块（保留）
├── composables/
│   ├── useGearDesign.ts
│   └── useKeySimulation.ts
├── components/
│   ├── gear/         # 齿轮参数、KPI、计算、校核、3D 画布
│   └── ...           # 平键组件（保留）
├── visualization/
│   ├── three/        # Three.js 渐开线齿轮与装配场景
│   └── layers/       # 平键 Konva 图层（保留）
└── tests/            # Vitest 单元测试
```

## 许可证

本项目采用 [MIT License](LICENSE)，版权署名 **moss**。
