# @whletsgo/page-studio

管理端使用 React 18、Ant Design 5，服务端从独立入口加载 NestJS、TypeORM 和 MySQL。两个入口各自只需要对应的宿主依赖。

## NestJS

安装 `npm i @whletsgo/page-studio`，在宿主应用配置默认 TypeORM 数据源。开启 autoLoadEntities，或者手动注册 Catalog 和 Page。关闭自动建表时，先执行随包提供的 schema.sql。首次启动初始化轮播表单。

```ts
import { PageModule } from '@whletsgo/page-studio/server'
import { UseGuards } from '@nestjs/common'

PageModule.register({
  adminPath: 'admin/v1/design',
  clientPath: 'client/v1/design',
  authorize: (area, write) => UseGuards(AdminGuard),
})
```

authorize 是必传的方法装饰器工厂，需使用宿主管理员鉴权。可将守卫依赖传入 imports 和 providers。area 为 home、custom 或 widgets。write 表示写操作。

客户端 GET /client/v1/design/home 获取已启用首页，未启用返回 null。GET /client/v1/design/:id 获取指定页面。保存立即生效，所有已保存页面均可通过 ID 公开读取，请勿存入私密数据。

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
  previewUrl="https://your-h5.example/#/pages-sub/design/index?live=1"
  pageUrl={id => 'https://your-h5.example/#/pages-sub/design/index?id=' + id}
/>
```

api 为宿主已鉴权的请求实例。request 返回解包后的数组或对象。images(urls, change, max) 可以接入文件选择器，resolveImage(url) 将图片地址转换为可访问的 URL。未配置预览地址时内置本地预览。

H5 页面使用 @whletsgo/page-uni 渲染，监听来自指定管理域名和父窗口的 design:update 消息，读取 event.data.blocks。注册监听后向管理端发送 {type:'design:ready'}。禁止使用通配来源。组件表单初始值见 src/carousel.json，来源为组件库 defaults/carousel.json。更新后只影响新部署，已有数据库通过组件中心维护。
