import { useState, useEffect, useRef, ReactNode } from "react";
import {
  Button,
  Card,
  Space,
  Table,
  Drawer,
  Input,
  InputNumber,
  Switch,
  Popconfirm,
  Modal,
  message,
  Carousel,
  Empty,
  Tag,
  Alert,
} from "antd";

type Field = {
  key: string;
  label: string;
  type: "images" | "number" | "switch" | "text";
  default: any;
  min?: number;
  max?: number;
};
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
  area: "home" | "custom" | "widgets";
  request: (
    method: "get" | "post" | "put" | "delete",
    path: string,
    data?: unknown,
  ) => Promise<any>;
  previewUrl?: string;
  pageUrl?: (id: number) => string;
  resolveImage?: (url: string) => string;
  images?: (
    urls: string[],
    change: (urls: string[]) => void,
    max: number,
  ) => ReactNode;
};
const names = { home: "模版装修", custom: "自定义模版", widgets: "组件中心" };
import sample = require("./carousel.json");
function Preview({
  blocks,
  previewUrl,
  resolveImage = (url) => url,
}: { blocks: Block[] } & Pick<Options, "previewUrl" | "resolveImage">) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [session, connect] = useState(0);
  const ready = session > 0;
  const origin = previewUrl ? new URL(previewUrl, location.href).origin : "";
  useEffect(() => {
    function receive(e: MessageEvent) {
      if (
        e.origin === origin &&
        e.source === frame.current?.contentWindow &&
        e.data?.type === "design:ready"
      )
        connect((n) => n + 1);
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [origin]);
  const resolved = blocks.map((b) =>
    b.type === "carousel"
      ? {
          ...b,
          props: { ...b.props, images: b.props.images.map(resolveImage) },
        }
      : b,
  );
  useEffect(() => {
    if (ready)
      frame.current?.contentWindow?.postMessage(
        { type: "design:update", blocks: resolved },
        origin,
      );
  }, [session, blocks, origin]);
  return (
    <div
      style={{
        position: "relative",
        height: 620,
        background: "white",
        overflow: "hidden",
        borderRadius: 14,
        boxShadow: "0 4px 24px #14284818",
      }}
    >
      {previewUrl && (
        <iframe
          ref={frame}
          title="H5 实时预览"
          src={previewUrl}
          style={{
            width: "100%",
            height: "100%",
            border: 0,
            visibility: ready ? "visible" : "hidden",
            position: "absolute",
          }}
        />
      )}
      {!ready && (
        <div style={{ height: "100%", overflow: "auto" }}>
          {previewUrl && <Tag>本地预览 · 等待 H5 连接</Tag>}
          {resolved.map(({ type, props: p }, i) =>
            type === "carousel" ? (
              <Carousel
                key={i + "-" + p.interval + "-" + p.autoplay}
                autoplay={p.autoplay}
                autoplaySpeed={p.interval}
                dots={p.dots}
              >
                {(p.images.length ? p.images : ["", "", ""]).map(
                  (src: string, n: number) =>
                    src ? (
                      <img
                        key={n}
                        src={src}
                        style={{ height: p.height / 2, objectFit: "cover" }}
                      />
                    ) : (
                      <div key={n}>
                        <div
                          style={{
                            height: p.height / 2,
                            display: "grid",
                            placeItems: "center",
                            color: "white",
                            background: ["#24665f", "#34527a", "#99552f"][n],
                          }}
                        >
                          轮播示例 0{n + 1} · 请选择图片
                        </div>
                      </div>
                    ),
                )}
              </Carousel>
            ) : (
              <Empty
                key={i}
                description={
                  type === "carousel"
                    ? "请选择轮播图片"
                    : type + " · 等待接入渲染器"
                }
              />
            ),
          )}
        </div>
      )}
      {!blocks.length && (
        <div
          style={{
            position: "absolute",
            inset: 24,
            display: "grid",
            placeItems: "center",
            border: "1px dashed #9aafc2",
            background: "white",
          }}
        >
          <Empty description="拖入组件，或点击左侧组件添加" />
        </div>
      )}
    </div>
  );
}

function Canvas({
  options,
  catalog,
  page,
  update,
}: {
  options: Options;
  catalog: Widget[];
  page: Page;
  update: (p: Page) => void;
}) {
  const [index, select] = useState(0);
  const [drag, setDrag] = useState<Widget | number>();
  const blocks = page.blocks;
  const current = blocks[index];
  const definition = (b: Block) => catalog.find((w) => w.type === b?.type);
  function replace(next: Block[], at: number) {
    update({ ...page, blocks: next });
    select(Math.max(0, Math.min(at, next.length - 1)));
  }
  function insert(item: Widget | number, at: number) {
    const next = blocks.slice();
    const block =
      typeof item === "number"
        ? next.splice(item, 1)[0]
        : {
            type: item.type,
            props: Object.fromEntries(
              item.fields.map((f) => [
                f.key,
                Array.isArray(f.default) ? [...f.default] : f.default,
              ]),
            ),
          };
    next.splice(at, 0, block);
    replace(next, at);
    setDrag(undefined);
  }
  function source(item: Widget | number) {
    return {
      draggable: true,
      onDragStart: (e: React.DragEvent) => {
        e.dataTransfer.setData("text/plain", "component");
        setDrag(item);
      },
      onDragEnd: () => setDrag(undefined),
    };
  }
  function target(at: number) {
    return {
      onDragOver: (e: React.DragEvent) => e.preventDefault(),
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        if (drag !== undefined) insert(drag, at);
      },
    };
  }
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "220px 415px minmax(240px,1fr)",
        gap: 22,
        minWidth: 920,
      }}
    >
      <section>
        <h3>组件库</h3>
        <Space direction="vertical" style={{ width: "100%" }}>
          {catalog.map((w) => (
            <Button
              block
              key={w.type}
              {...source(w)}
              onClick={() => insert(w, blocks.length)}
            >
              ＋ {w.name}
            </Button>
          ))}
        </Space>
        <h3>页面顺序 · {blocks.length}</h3>
        {blocks.map((b, i) => (
          <div key={i} {...target(i)} style={{ marginBottom: 8 }}>
            <Button
              block
              {...source(i)}
              type={i === index ? "primary" : "default"}
              onClick={() => select(i)}
            >
              ⠿　{i + 1}　{definition(b)?.name || b.type}
            </Button>
          </div>
        ))}
        {current && (
          <Space size={4}>
            <Button
              size="small"
              disabled={!index}
              onClick={() => insert(index, index - 1)}
            >
              上移
            </Button>
            <Button
              size="small"
              disabled={index === blocks.length - 1}
              onClick={() => insert(index, index + 1)}
            >
              下移
            </Button>
            <Button
              size="small"
              danger
              onClick={() =>
                replace(
                  blocks.filter((_, i) => i !== index),
                  index,
                )
              }
            >
              移除
            </Button>
          </Space>
        )}
      </section>
      <div
        style={{ padding: 20, background: "#f1f5f9", position: "relative" }}
        {...target(
          typeof drag === "number" ? blocks.length - 1 : blocks.length,
        )}
      >
        <Preview blocks={blocks} {...options} />
        {drag !== undefined && (
          <div
            style={{
              position: "absolute",
              inset: 20,
              background: "#e6f4ffed",
              border: "2px dashed #1677ff",
              display: "grid",
              placeItems: "center",
            }}
          >
            松开添加到页面末尾
          </div>
        )}
      </div>
      <section>
        <h3>{definition(current)?.name || "组件设置"}</h3>
        {!current && <Empty description="添加组件后即可配置" />}
        {definition(current)?.fields.map((f) => {
          const value = current.props[f.key] ?? f.default;
          function change(v: any) {
            replace(
              blocks.map((b, i) =>
                i === index ? { ...b, props: { ...b.props, [f.key]: v } } : b,
              ),
              index,
            );
          }
          return (
            <div key={index + f.key} style={{ marginBottom: 20 }}>
              <div style={{ marginBottom: 6 }}>{f.label}</div>
              {f.type === "images" ? (
                options.images ? (
                  options.images(value, change, f.max ?? 20)
                ) : (
                  <Input.TextArea
                    placeholder="每行一个图片地址"
                    value={value.join("\n")}
                    onChange={(
                      e: React.ChangeEvent<
                        HTMLInputElement | HTMLTextAreaElement
                      >,
                    ) => change(e.target.value.split("\n"))}
                  />
                )
              ) : f.type === "switch" ? (
                <Switch checked={value} onChange={change} />
              ) : f.type === "number" ? (
                <InputNumber
                  min={f.min}
                  max={f.max}
                  value={value}
                  onChange={change}
                />
              ) : (
                <Input
                  value={value}
                  onChange={(
                    e: React.ChangeEvent<
                      HTMLInputElement | HTMLTextAreaElement
                    >,
                  ) => change(e.target.value)}
                />
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}

export function PageStudio(options: Options) {
  const { area, request, pageUrl } = options;
  const widgets = area === "widgets";
  const [pages, setPages] = useState<Page[]>([]);
  const [catalog, setCatalog] = useState<Widget[]>([]);
  const [draft, setDraft] = useState<Page>();
  const [json, setJson] = useState("");
  const [type, setType] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  async function reload() {
    const [list, items] = await Promise.all([
      widgets ? [] : request("get", area),
      request("get", widgets ? "widgets" : area + "/catalog"),
    ]);
    setPages(list);
    setCatalog(items);
  }
  useEffect(() => {
    reload().catch(() => message.error("加载装修数据失败"));
  }, [area]);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      setOpen(false);
      setDraft(undefined);
      message.success("操作成功");
      await reload();
    } catch (e) {
      message.error(
        typeof e === "string" ? e : e instanceof Error ? e.message : "请求失败",
      );
    } finally {
      setBusy(false);
    }
  }
  function edit(w?: Widget) {
    setType(w?.type || "");
    setJson(JSON.stringify(w || sample, null, 2));
    setOpen(true);
  }
  function remove(id: number | string) {
    return (
      <Popconfirm
        title="确认删除？"
        onConfirm={() => run(() => request("delete", area + "/" + id))}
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
          onClick={() =>
            widgets ? edit() : setDraft({ title: "", blocks: [] })
          }
        >
          ＋ 新增{widgets ? "组件" : "模版"}
        </Button>
      }
    >
      {widgets ? (
        <Table
          rowKey="type"
          dataSource={catalog}
          columns={[
            { title: "组件名称", dataIndex: "name" },
            { title: "组件标识", dataIndex: "type" },
            {
              title: "表单字段",
              render: (_, w) => w.fields.map((f) => f.label).join("、"),
            },
            {
              title: "操作",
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
            { title: "ID", dataIndex: "id" },
            {
              title: "模版名称",
              render: (_, p) => (
                <Space>
                  {p.title}
                  {p.active && <Tag color="green">当前首页</Tag>}
                </Space>
              ),
            },
            { title: "组件数", render: (_, p) => p.blocks.length },
            {
              title: "操作",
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
                  {area === "home" && (
                    <Popconfirm
                      title={p.active ? "恢复原首页？" : "立即切换首页？"}
                      onConfirm={() =>
                        run(() =>
                          request("put", "active/" + (p.active ? 0 : p.id)),
                        )
                      }
                    >
                      <Button type="link">
                        {p.active ? "恢复原首页" : "应用为首页"}
                      </Button>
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
        title={type ? "编辑组件" : "新增组件"}
        open={open}
        confirmLoading={busy}
        onCancel={() => setOpen(false)}
        onOk={() =>
          run(() =>
            request(
              type ? "put" : "post",
              type ? "widgets/" + type : "widgets",
              JSON.parse(json),
            ),
          )
        }
      >
        <Alert message="type 是渲染器标识。新增类型需同步接入客户端，复用轮播时请编辑 carousel。" />
        <Input.TextArea
          rows={20}
          style={{ fontFamily: "monospace" }}
          value={json}
          onChange={(
            e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
          ) => setJson(e.target.value)}
        />
      </Modal>
      <Drawer
        title={draft?.id ? "编辑模版" : "新增模版"}
        width={1120}
        open={!!draft}
        onClose={() => setDraft(undefined)}
        extra={
          <Button
            type="primary"
            loading={busy}
            disabled={!draft?.title.trim() || !draft.blocks.length}
            onClick={() =>
              run(() =>
                request(
                  draft?.id ? "put" : "post",
                  draft?.id ? area + "/" + draft.id : area,
                  draft,
                ),
              )
            }
          >
            保存模版
          </Button>
        }
      >
        {draft && (
          <>
            <Input
              maxLength={80}
              placeholder="请输入模版名称"
              value={draft.title}
              onChange={(
                e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
              ) => setDraft({ ...draft, title: e.target.value })}
              style={{ marginBottom: 16 }}
            />
            <Canvas
              options={options}
              page={draft}
              catalog={catalog}
              update={setDraft}
            />
          </>
        )}
      </Drawer>
    </Card>
  );
}
