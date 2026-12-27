import React, { useEffect, useRef, useState } from 'react';
import { Empty, Carousel, Tag } from 'antd';
import { useDesign, MessageEventProps } from '../context';
import { Wrapper } from './index.styled';

export type ComponentTreeWidgetProps = {};

// The disconnected canvas uses a fixed 375px viewport.
function localStyle(style: Record<string, string | number> = {}): React.CSSProperties {
  const css: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(style)) {
    if (
      !/^(width|height|maxWidth|minHeight|opacity|display|overflow|backgroundColor|padding(Top|Right|Bottom|Left)|margin(Top|Right|Bottom|Left)|border(Width|Style|Color|(Top|Bottom)(Left|Right)Radius))$/.test(
        key,
      )
    )
      continue;
    if (typeof value === 'number') css[key] = value;
    else if (typeof value === 'string')
      css[key] = value.replace(/^(-?[\d.]+)rpx$/, (_, n) => Number(n) / 2 + 'px');
  }
  if (Object.keys(css).some((k) => k.endsWith('Radius'))) css.overflow ??= 'hidden';
  return css;
}

const ComponentTreeWidget: React.FC<ComponentTreeWidgetProps> = () => {
  const {
    selectedList,
    activeIndex,
    isDragging,
    widgetName,
    isPreviewing,
    initialWidgets,
    previewUrl,
    resolveImage,
    onDropAddItem,
    onClickEditItem,
    onClickDelete,
    onMove,
  } = useDesign();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [session, connect] = useState(0);
  const origin = previewUrl ? new URL(previewUrl, location.href).origin : '';
  const [height, resize] = useState(667);
  const [hint, setHint] = useState<number>();
  const resolve = (url: string) => resolveImage?.(url) ?? url;
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (
        !iframeRef.current ||
        event.source !== iframeRef.current.contentWindow ||
        event.origin !== origin
      )
        return;
      const message = event.data;
      if (message?.type === 'design:ready') {
        connect((n) => n + 1);
        return;
      }
      if (message?.type === 'design:resize' && Number.isFinite(message.height)) {
        resize(Math.max(667, Math.min(100000, Math.ceil(message.height))));
        return;
      }
      if (isPreviewing || message?.type !== 'design:action') return;
      const { method, data } = message as MessageEventProps;
      if (!Number.isInteger(data?.activeIndex)) return;
      switch (method) {
        case 'onDropAddItem':
          onDropAddItem(data);
          break;
        case 'onClickEditItem':
          onClickEditItem(data);
          break;
        case 'onClickDelete':
          onClickDelete(data);
          break;
        case 'onChangeState':
          if (Number.isInteger(data.from)) onMove(data.from!, data.activeIndex);
          break;
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [origin, isPreviewing, onDropAddItem, onClickEditItem, onClickDelete, onMove]);

  const list = selectedList.map((item) => {
    const data = { ...item.data };
    const fields = initialWidgets.find((w) => w.en === item.name)?.schema ?? [];
    for (const f of fields) {
      const v = data[f.key];
      if (f.type === 'images' && Array.isArray(v)) data[f.key] = v.map(resolve);
      if (f.type === 'entries' && Array.isArray(v))
        data[f.key] = v.map((entry) => ({ ...entry, icon: entry.icon ? resolve(entry.icon) : '' }));
    }
    return { ...item, data };
  });
  useEffect(() => {
    if (!session) return;
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: 'design:update',
        selectedList: list,
        activeIndex,
        isDragging,
        widgetName,
        isPreviewing,
        initialWidgets: initialWidgets.map(({ en, name }) => ({ en, name })),
        blocks: list.map((item) => ({ type: item.name, props: item.data })),
      },
      origin,
    );
  }, [
    selectedList,
    activeIndex,
    isDragging,
    widgetName,
    isPreviewing,
    session,
    initialWidgets,
    origin,
    resolveImage,
  ]);

  // Same drag payload when the host has no H5 preview configured.
  function position(e: React.DragEvent<HTMLDivElement>) {
    const nodes = Array.from(e.currentTarget.querySelectorAll('[data-block]'));
    const at = nodes.findIndex((node) => {
      const rect = node.getBoundingClientRect();
      return e.clientY < rect.top + rect.height / 2;
    });
    return at < 0 ? nodes.length : at;
  }
  return (
    <Wrapper>
      <div
        style={{
          width: 375,
          flexShrink: 0,
          background: '#fff',
          minHeight: 667,
        }}
      >
        {previewUrl && (
          <iframe
            ref={iframeRef}
            title="H5 实时预览"
            width={375}
            height={height}
            style={{
              display: 'block',
              position: session ? 'relative' : 'absolute',
              visibility: session ? 'visible' : 'hidden',
              border: 0,
            }}
            src={previewUrl}
          />
        )}
        {!session && (
          <div
            style={{ minHeight: 667 }}
            onDragOver={(e) => {
              if (!isDragging || isPreviewing) return;
              e.preventDefault();
              setHint(position(e));
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (!isPreviewing && isDragging)
                onDropAddItem({
                  activeIndex: position(e),
                  widgetName: e.dataTransfer.getData('widgetName') || widgetName,
                });
              setHint(undefined);
            }}
          >
            {previewUrl && <Tag>本地预览 · 等待 H5 连接</Tag>}
            {!list.length && <Empty style={{ paddingTop: 200 }} description="从左侧拖入组件" />}
            {list.map(({ id, name, data: p }, i) => (
              <div
                key={id}
                data-block={id}
                onClick={() => !isPreviewing && onClickEditItem({ activeIndex: i })}
                style={{
                  ...localStyle(p.elementStyle),
                  outline: !isPreviewing && i === activeIndex ? '2px solid #1677ff' : 'none',
                  outlineOffset: -2,
                  borderTop: isDragging && hint === i ? '3px solid #1677ff' : undefined,
                }}
              >
                {name === 'carousel' ? (
                  <Carousel autoplay={p.autoplay} autoplaySpeed={p.interval} dots={p.dots}>
                    {(p.images.length ? p.images : ['', '', '']).map((url: string, n: number) => (
                      <div key={n}>
                        {url ? (
                          <img
                            src={url}
                            style={{
                              width: '100%',
                              height: localStyle(p.elementStyle).height ?? p.height / 2,
                              objectFit: 'cover',
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              height: localStyle(p.elementStyle).height ?? p.height / 2,
                              display: 'grid',
                              placeItems: 'center',
                              color: 'white',
                              background: ['#24665f', '#34527a', '#99552f'][n],
                            }}
                          >
                            轮播示例 0{n + 1} · 请选择图片
                          </div>
                        )}
                      </div>
                    ))}
                  </Carousel>
                ) : (
                  <Empty description={name} />
                )}
              </div>
            ))}
            {isDragging && hint === list.length && (
              <div style={{ height: 3, background: '#1677ff' }} />
            )}
          </div>
        )}
      </div>
    </Wrapper>
  );
};
export default ComponentTreeWidget;
