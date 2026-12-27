# @whletsgo/page-studio

React 拖拽编辑器，支持 Formily 动态表单、组件排序和 iframe 预览。安装 `npm i @whletsgo/page-studio`，宿主提供 React、React DOM 和 Ant Design 5。

从 0.5.0 起移除 PageStudio 和 carousel.json 导出。宿主维护列表、组件目录、默认数据及保存接口。新增时传空数组，编辑时传已有组件列表，每次编辑独立挂载，关闭时卸载。

```tsx
import { VisualDesign } from '@whletsgo/page-studio'

{draft && (
  <VisualDesign
    open
    title={draft.title}
    onTitleChange={title => setDraft({ ...draft, title })}
    template={draft.items}
    initialWidgets={widgets}
    previewUrl="/preview/?live=1"
    loading={saving}
    onCancel={() => setDraft(undefined)}
    onOk={items => save(draft.title, items)}
  />
)}
```

template 是 SelectedItemTypes[]，每项含 id、name 和 data。initialWidgets 是 WidgetTypes[]，每项含 en、name、schema 和 data，其中 en 对应已选项的 name。拖入、切换组件和保存前执行 Formily 校验。onOk 仅返回已选组件列表。可使用 images 接入图片选择器、resolveImage 解析资源地址、pageUrl 提供已保存页面的二维码链接。

预览站通过 design:ready 建立连接，接收 design:update 并返回 design:action。请验证消息来源和父窗口。使用 uniapp-components-preview 时，页面由 @whletsgo/page-uni 渲染。

0.6.0 提供 color（六位十六进制）、target（站内路径或模板编号）、entries（名称、图标和目标）和 regions（底图框选与百分比坐标）字段。regions 从当前表单的 images[0] 读取底图。目录项 pinnedTop 为 true 时，该组件固定在列表顶部，页面只能放一个置顶组件。

## 0.7.0

右侧分为「配置属性」和「元素配置」。多图、入口及热区支持拖动手柄排序，也可聚焦手柄后按空格拾取、方向键移动、空格放下或 Esc 取消。排序只改变数组顺序。

保留字段 `data.elementStyle` 用于组件实例样式。业务方保存模板时请将它一起传递至 `block.props.elementStyle`，并在读回模板时保留。配合 page-uni 0.3.0 的 PageRenderer 使用。旧模板无此字段时保留原有样式。
