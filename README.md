# react-visual-design

## 页面装修

满山乡遇使用 `@whletsgo/page-studio`。从 0.5.0 起，表格和接口适配由管理后台维护，[包入口](studio/src/index.tsx) 仅导出 VisualDesign 和类型。编辑器直接编译 [packages/design/src/VisualDesign](packages/design/src/VisualDesign/index.tsx) 和原 [Drag](packages/design/src/components/Drag/index.tsx)。

1. CompositePanel 使用组件中心的数据生成拖拽项。Drag 将组件标识写入 widgetName。
2. ComponentTreeWidget 通过 iframe 与独立的 uniapp-components-preview 站点交换数据。H5 根据落点发送 onDropAddItem，以 onClickEditItem、onClickDelete、onChangeState 回传选择、删除和排序。
3. VisualDesign 维护 selectedList 和 activeIndex。SettingsPanel 通过 Formily 把配置更新到当前实例。在保存、切换组件和拖入新组件前先校验右侧表单。保存时适配层仅提交 type 和 props，编辑态 ID 不入库。

在 studio 目录运行 `pnpm install --frozen-lockfile` 和 `pnpm build`。构建预览站后运行 `pnpm test:drag` 验证实际拖拽。发布范围由 studio/package.json 限定。原业务组件和接口示例不进入正式包。

## 原项目文档开发

Install dependencies,

```bash
$ npm i
```

Start the dev server,

```bash
$ npm start
```

Build documentation,

```bash
$ npm run docs:build
```

Run test,

```bash
$ npm test
```

Build library via `father-build`,

```bash
$ npm run build
```
