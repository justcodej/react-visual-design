import React, { useRef, useState } from 'react';
import { Button, Input, InputNumber } from 'antd';
import { SortableList } from './SortableList';
import { useDesign } from '../context';

type Item = {
  title: string;
  target: string;
  icon?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};
type Point = { x: number; y: number };
type Props = { value?: Item[]; onChange: (items: Item[]) => void; max: number; regions?: boolean };
export const targetHint = '模板 ID 或 /pages… 路径';
export const validTarget = (value: unknown) =>
  typeof value === 'string' &&
  (value === '' ||
    (/^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value))) ||
    (value.length <= 500 && /^\/pages(?:-sub)?\/[\w/-]+(?:\?[^\s#]*)?$/.test(value)));

export function collectionError(list: unknown, regions: boolean, min: number, max: number) {
  if (!Array.isArray(list) || list.length < min || list.length > max)
    return '请配置 ' + min + ' 至 ' + max + ' 项';
  for (const [i, item] of list.entries()) {
    const msg = '第 ' + (i + 1) + ' 项';
    if (typeof item?.title !== 'string' || !item.title.trim() || item.title.length > 40)
      return msg + '请填写名称';
    if (!validTarget(item.target) || (regions && !item.target))
      return msg + '请填写有效的模板 ID 或小程序路径';
    if (
      !regions &&
      item.icon &&
      (typeof item.icon !== 'string' ||
        item.icon.length > 2048 ||
        /^(?!https?:)[a-z]+:/i.test(item.icon.trim()))
    )
      return msg + '图标地址错误';
    if (regions) {
      const { x, y, width, height } = item;
      if (
        ![x, y, width, height].every(Number.isFinite) ||
        x < 0 ||
        y < 0 ||
        width <= 0 ||
        height <= 0 ||
        x + width > 100.0001 ||
        y + height > 100.0001
      )
        return msg + '超出图片范围';
    }
  }
  return '';
}
const round = (n: number) => Math.round(n * 100) / 100;
function rect(a: Point, b: Point) {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: round(Math.abs(a.x - b.x)),
    height: round(Math.abs(a.y - b.y)),
  };
}
function point(e: React.PointerEvent<HTMLDivElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  const pct = (n: number) => round(Math.min(100, Math.max(0, n * 100)));
  return { x: pct((e.clientX - box.left) / box.width), y: pct((e.clientY - box.top) / box.height) };
}

export function Collection({ value = [], onChange, max, regions }: Props) {
  const { images, formData, resolveImage } = useDesign();
  const source = formData?.values.images?.[0];
  const start = useRef<Point>();
  const [draft, setDraft] = useState<ReturnType<typeof rect>>();
  const update = (i: number, patch: Partial<Item>) =>
    onChange(value.map((item, index) => (index === i ? { ...item, ...patch } : item)));
  function finish(e: React.PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const bounds = rect(start.current, point(e));
    start.current = undefined;
    setDraft(undefined);
    if (bounds.width >= 1 && bounds.height >= 1 && value.length < max)
      onChange([...value, { ...bounds, title: '热区 ' + (value.length + 1), target: '' }]);
  }
  return (
    <div style={{ width: '100%' }}>
      {regions && (
        <div style={{ marginBottom: 8 }}>
          <div>{source ? '在底图上拖动框选，可在下方微调百分比。' : '请先选择底图'}</div>
          {source && (
            <div
              aria-label="框选热区"
              style={{
                position: 'relative',
                cursor: 'crosshair',
                touchAction: 'none',
                userSelect: 'none',
              }}
              onPointerDown={(e) => {
                if (e.button !== 0 || value.length >= max) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                start.current = point(e);
              }}
              onPointerMove={(e) => {
                if (start.current) setDraft(rect(start.current, point(e)));
              }}
              onPointerUp={finish}
              onPointerCancel={() => {
                start.current = undefined;
                setDraft(undefined);
              }}
            >
              <img
                draggable={false}
                src={resolveImage?.(source) || source}
                style={{ display: 'block', width: '100%', pointerEvents: 'none' }}
              />
              {[...value, ...(draft ? [draft] : [])].map((r, i) => (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    left: r.x + '%',
                    top: r.y + '%',
                    width: r.width + '%',
                    height: r.height + '%',
                    background: '#1677ff44',
                    border: '1px solid #1677ff',
                    color: '#fff',
                    pointerEvents: 'none',
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                  }}
                >
                  {i + 1}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <SortableList items={value} onChange={onChange} label={regions ? '热区' : '入口'}>
        {(item, i, handle, remove) => (
          <div
            style={{ padding: 8, border: '1px solid #eee', borderRadius: 6, background: '#fff' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              {handle}
              <span>#{i + 1}</span>
              <Button style={{ marginLeft: 'auto' }} size="small" danger onClick={remove}>
                删除
              </Button>
            </div>
            <Input
              value={item.title}
              maxLength={40}
              placeholder="名称"
              onChange={(e) => update(i, { title: e.target.value })}
            />
            <Input
              style={{ margin: '6px 0' }}
              value={item.target}
              placeholder={targetHint}
              onChange={(e) => update(i, { target: e.target.value.trim() })}
            />
            {regions ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                {(['x', 'y', 'width', 'height'] as const).map((key, n) => (
                  <label key={key}>
                    {['左', '上', '宽', '高'][n]} %
                    <InputNumber
                      value={item[key]}
                      precision={2}
                      size="small"
                      onChange={(v) => update(i, { [key]: v })}
                    />
                  </label>
                ))}
              </div>
            ) : images ? (
              images(item.icon ? [item.icon] : [], (urls) => update(i, { icon: urls[0] || '' }), 1)
            ) : (
              <Input
                placeholder="图标地址"
                value={item.icon}
                onChange={(e) => update(i, { icon: e.target.value })}
              />
            )}
          </div>
        )}
      </SortableList>
      {!regions && (
        <Button
          block
          type="dashed"
          disabled={value.length >= max}
          onClick={() => onChange([...value, { title: '', icon: '', target: '' }])}
        >
          添加入口
        </Button>
      )}
    </div>
  );
}
