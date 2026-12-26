import VisualDesign from '../../packages/design/src/VisualDesign';
export { VisualDesign };
export type {
  VisualDesignProps,
  SelectedItemTypes,
  WidgetTypes,
} from '../../packages/design/src/VisualDesign/context';
import { useState, useEffect, ReactNode } from 'react';
import { Button, Card, Space, Table, Input, Popconfirm, Modal, message, Tag, Alert } from 'antd';

import type { Field } from '../../packages/design/src/VisualDesign/context';
type Widget = { name: string; type: string; fields: Field[] };
type Block = { type: string; props: Record<string, any> };
type Page = {
  id?: number;
  title: string;
  revision?: number;
  blocks: Block[];
  active?: boolean;
};
type Options = {
  area: 'home' | 'custom' | 'widgets';
  request: (
    method: 'get' | 'post' | 'put' | 'delete',
    path: string,
    data?: unknown,
  ) => Promise<any>;
  previewUrl?: string;
  pageUrl?: (id: number) => string;
  resolveImage?: (url: string) => string;
  images?: (urls: string[], change: (urls: string[]) => void, max: number) => ReactNode;
};
const names = { home: '模版装修', custom: '自定义模版', widgets: '组件中心' };
import sample = require('./carousel.json');
export function PageStudio(options: Options) {
  const { area, request, pageUrl } = options;
  const widgets = area === 'widgets';
  const [pages, setPages] = useState<Page[]>([]);
  const [catalog, setCatalog] = useState<Widget[]>([]);
  const [draft, setDraft] = useState<Page>();
  const [json, setJson] = useState('');
  const [type, setType] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  async function reload() {
    const [list, items] = await Promise.all([
      widgets ? [] : request('get', area),
      request('get', widgets ? 'widgets' : area + '/catalog'),
    ]);
    setPages(list);
    setCatalog(items);
  }
  useEffect(() => {
    reload().catch(() => message.error('加载装修数据失败'));
  }, [area]);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      setOpen(false);
      setDraft(undefined);
      message.success('操作成功');
      await reload();
    } catch (e) {
      message.error(typeof e === 'string' ? e : e instanceof Error ? e.message : '请求失败');
    } finally {
      setBusy(false);
    }
  }
  function edit(w?: Widget) {
    setType(w?.type || '');
    setJson(JSON.stringify(w || sample, null, 2));
    setOpen(true);
  }
  function remove(id: number | string) {
    return (
      <Popconfirm
        title="确认删除？"
        onConfirm={() => run(() => request('delete', area + '/' + id))}
      >
        <Button type="link" danger>
          删除
        </Button>
      </Popconfirm>
    );
  }
  return (
    <Card
      title={names[area]}
      extra={
        <Button
          type="primary"
          onClick={() => (widgets ? edit() : setDraft({ title: '', blocks: [] }))}
        >
          ＋ 新增{widgets ? '组件' : '模版'}
        </Button>
      }
    >
      {widgets ? (
        <Table
          rowKey="type"
          dataSource={catalog}
          columns={[
            { title: '组件名称', dataIndex: 'name' },
            { title: '组件标识', dataIndex: 'type' },
            {
              title: '表单字段',
              render: (_, w) => w.fields.map((f) => f.label).join('、'),
            },
            {
              title: '操作',
              render: (_, w) => (
                <>
                  <Button type="link" onClick={() => edit(w)}>
                    编辑 JSON
                  </Button>
                  {remove(w.type)}
                </>
              ),
            },
          ]}
        />
      ) : (
        <Table
          rowKey="id"
          dataSource={pages}
          columns={[
            { title: 'ID', dataIndex: 'id' },
            {
              title: '模版名称',
              render: (_, p) => (
                <Space>
                  {p.title}
                  {p.active && <Tag color="green">当前首页</Tag>}
                </Space>
              ),
            },
            { title: '组件数', render: (_, p) => p.blocks.length },
            {
              title: '操作',
              render: (_, p) => (
                <Space size={0}>
                  <Button type="link" onClick={() => setDraft(p)}>
                    编辑
                  </Button>
                  {pageUrl && (
                    <Button type="link" href={pageUrl(p.id!)} target="_blank">
                      H5 预览
                    </Button>
                  )}
                  {area === 'home' && (
                    <Popconfirm
                      title={p.active ? '恢复原首页？' : '立即切换首页？'}
                      onConfirm={() => run(() => request('put', 'active/' + (p.active ? 0 : p.id)))}
                    >
                      <Button type="link">{p.active ? '恢复原首页' : '应用为首页'}</Button>
                    </Popconfirm>
                  )}
                  {!p.active && remove(p.id!)}
                </Space>
              ),
            },
          ]}
        />
      )}
      <Modal
        width={640}
        title={type ? '编辑组件' : '新增组件'}
        open={open}
        confirmLoading={busy}
        onCancel={() => setOpen(false)}
        onOk={() =>
          run(() =>
            request(type ? 'put' : 'post', type ? 'widgets/' + type : 'widgets', JSON.parse(json)),
          )
        }
      >
        <Alert message="type 是渲染器标识。新增类型需同步接入客户端，复用轮播时请编辑 carousel。" />
        <Input.TextArea
          rows={20}
          style={{ fontFamily: 'monospace' }}
          value={json}
          onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setJson(e.target.value)
          }
        />
      </Modal>
      {draft && (
        <VisualDesign
          open
          title={draft.title}
          loading={busy}
          onTitleChange={(title) => setDraft({ ...draft, title })}
          template={draft.blocks.map(({ type, props }, index) => ({
            id: 'saved-' + index,
            name: type,
            data: props,
          }))}
          initialWidgets={catalog.map((w) => ({
            en: w.type,
            name: w.name,
            schema: w.fields,
            data: Object.fromEntries(w.fields.map((f) => [f.key, f.default])),
          }))}
          previewUrl={options.previewUrl}
          pageUrl={draft.id ? pageUrl?.(draft.id) : undefined}
          resolveImage={options.resolveImage}
          images={options.images}
          onCancel={() => setDraft(undefined)}
          onOk={(selectedList) =>
            run(() =>
              request(draft.id ? 'put' : 'post', draft.id ? area + '/' + draft.id : area, {
                ...draft,
                blocks: selectedList.map(({ name, data }) => ({ type: name, props: data })),
              }),
            )
          }
        />
      )}
    </Card>
  );
}
