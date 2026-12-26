# @whletsgo/page-studio

React 拖拽装修组件，支持 JSON 动态表单、组件排序和 iframe 预览。安装 `npm i @whletsgo/page-studio`，宿主提供 React、React DOM、Ant Design 5 和请求函数。

## 编辑器来源

PageStudio 负责模版表格与接口适配，编辑时挂载本仓库 packages/design/src/VisualDesign。可单独导入 VisualDesign。左侧 CompositePanel 通过 components/Drag 写入 widgetName，ComponentTreeWidget 将 selectedList、activeIndex 和预览状态同步到 H5。右侧 SettingsPanel 使用 Formily 表单，切换组件、拖入和保存前执行校验。保存时将编辑数据转换成 blocks。

在独立预览站构建 H5 后，可在 studio 目录执行 `pnpm test:drag`。测试运行 Chrome 并直接加载生产构建产物，无需启动开发服务。可通过 PREVIEW_DIST 指定预览构建目录。

## 接口约定

管理端相对路径如下。

- GET home、custom 列出模版，POST 新增，PUT 或 DELETE 追加 /:id。保存包含 title 和 blocks，编辑时还要传 revision。
- GET home/catalog 或 custom/catalog 获取可拖入的组件。
- PUT active/:id 切换首页，0 恢复宿主首页。
- GET widgets 列出组件，POST 新增，PUT 或 DELETE 追加 /:type。组件中心支持 images、switch、number、text 四种字段。新增类型还需扩展对应客户端渲染分支。

## React

```tsx
import { PageStudio } from '@whletsgo/page-studio'

<PageStudio
  area="home"
  request={async (method, path, data) =>
    (await api.request({method, url: '/design/' + path, data})).data}
  previewUrl="https://your-h5.example/?live=1"
  pageUrl={id => 'https://your-h5.example/?id=' + id}
/>
```

api 为宿主已鉴权的请求实例。request 返回解包后的数组或对象。images(urls, change, max) 可以接入文件选择器，resolveImage(url) 将图片地址转换为可访问的 URL。未配置预览地址时内置本地预览。

H5 页面使用 @whletsgo/page-uni 渲染，监听来自指定管理域名和父窗口的 design:update 消息，读取 event.data.blocks。注册监听后向管理端发送 {type:'design:ready'}。禁止使用通配来源。组件表单初始值见 src/carousel.json，来源为组件库 defaults/carousel.json。拖入时使用组件中心返回的字段默认值。
