import React from 'react';
import {
  Button,
  Collapse,
  ColorPicker,
  InputNumber,
  Popconfirm,
  Select,
  Slider,
  Tooltip,
} from 'antd';
import { UndoOutlined } from '@ant-design/icons';
import { useDesign } from '../context';
import { ElementPanel } from './index.styled';

type Style = Record<string, string | number>;
const edges = ['Top', 'Right', 'Bottom', 'Left'];
const corners = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'];
const units = ['rpx', 'px', '%'].map((value) => ({ label: value, value }));

export function ElementSettings() {
  const { selectedList, activeIndex, formData, initialWidgets } = useDesign();
  const [unitChoice, setUnitChoice] = React.useState<Record<string, string>>({});
  const item = selectedList[activeIndex];
  const style: Style = item.data.elementStyle ?? {};
  function patch(keys: string[], value?: string | number) {
    const next = { ...formData?.values.elementStyle };
    for (const key of keys) {
      if (value === undefined) delete next[key];
      else next[key] = value;
    }
    formData?.setValuesIn('elementStyle', next);
  }
  function row(label: string, key: string, child: React.ReactNode) {
    return (
      <div key={key} className="element-line">
        <span>{label}</span>
        <div className="element-controls">{child}</div>
        <Tooltip title="恢复默认">
          <Button
            size="small"
            type="text"
            aria-label={'重置' + label}
            disabled={style[key] === undefined}
            icon={<UndoOutlined />}
            onClick={() => patch([key])}
          />
        </Tooltip>
      </div>
    );
  }
  function length(label: string, key: string, min = 0, allowPercent = true) {
    const raw = String(style[key] ?? '');
    const unit = raw.match(/(rpx|px|%)$/)?.[0] ?? unitChoice[key] ?? 'rpx';
    const n = raw ? parseFloat(raw) : null;
    return row(
      label,
      key,
      <div className="length-field">
        <InputNumber
          aria-label={label}
          placeholder="默认"
          controls={false}
          min={min}
          max={3000}
          precision={2}
          value={n}
          onChange={(v) => patch([key], v == null ? undefined : v + unit)}
        />
        <Select
          aria-label={label + '单位'}
          value={unit}
          options={allowPercent ? units : units.slice(0, 2)}
          onChange={(u) => {
            setUnitChoice((prev) => ({ ...prev, [key]: u }));
            if (n !== null) patch([key], n + u);
          }}
        />
      </div>,
    );
  }
  function color(label: string, key: string) {
    const current = style[key] as string | undefined;
    return row(
      label,
      key,
      <ColorPicker
        value={current ?? null}
        allowClear
        onChange={(c) => patch([key], c.cleared ? undefined : c.toHexString())}
        showText={() => current ?? '默认'}
      />,
    );
  }
  function choice(label: string, key: string, options: Record<string, string>) {
    return row(
      label,
      key,
      <Select
        value={style[key]}
        aria-label={label}
        placeholder="默认"
        options={Object.entries(options).map(([value, label]) => ({ value, label }))}
        onChange={(v) => patch([key], v)}
      />,
    );
  }
  function box(label: string, keys: string[], negative = false) {
    const unified = keys.every((k) => style[k] === style[keys[0]]);
    return (
      <div className="element-box">
        <div className="element-line">
          <span>统一设置</span>
          <InputNumber
            aria-label={label + '统一设置'}
            placeholder={unified ? '默认' : '多个值'}
            precision={2}
            addonAfter="rpx"
            min={negative ? -750 : 0}
            max={3000}
            controls={false}
            value={
              unified && String(style[keys[0]]).endsWith('rpx')
                ? parseFloat(String(style[keys[0]]))
                : null
            }
            onChange={(v) => patch(keys, v == null ? undefined : v + 'rpx')}
          />
          <Button
            type="text"
            size="small"
            icon={<UndoOutlined />}
            aria-label={'重置' + label}
            onClick={() => patch(keys)}
          />
        </div>
        {keys.map((k, i) =>
          length(
            (label === '圆角' ? ['左上', '右上', '右下', '左下'] : ['上', '右', '下', '左'])[i] +
              label,
            k,
            negative ? -750 : 0,
          ),
        )}
      </div>
    );
  }
  const opacity = Number(style.opacity ?? 1);
  return (
    <ElementPanel>
      <div className="element-info">
        <span>
          {initialWidgets.find((w) => w.en === item.name)?.name} / {item.name}
        </span>
        <Popconfirm title="恢复此组件的默认样式？" onConfirm={() => patch(Object.keys(style))}>
          <Button type="link" size="small" disabled={!Object.keys(style).length}>
            重置样式
          </Button>
        </Popconfirm>
      </div>
      {length('宽度', 'width')}
      {length('高度', 'height')}
      {length('最大宽度', 'maxWidth')}
      {length('最小高度', 'minHeight')}
      {choice('展示', 'display', {
        block: '块级',
        'inline-block': '行内块',
        flex: '弹性布局',
        none: '隐藏',
      })}
      {choice('溢出', 'overflow', { visible: '显示', hidden: '裁剪' })}
      {row(
        '透明度',
        'opacity',
        <div className="opacity-field">
          <Slider
            min={0}
            max={100}
            value={Math.round(opacity * 100)}
            onChange={(v) => patch(['opacity'], v / 100)}
          />
          <span>{Math.round(opacity * 100)}%</span>
        </div>,
      )}
      <Collapse
        ghost
        size="small"
        items={[
          { key: 'background', label: '背景', children: <>{color('背景色', 'backgroundColor')}</> },
          {
            key: 'shadow',
            label: '阴影',
            children: (
              <>
                {color('阴影颜色', 'shadowColor')}
                {length('水平偏移', 'shadowX', -750, false)}
                {length('垂直偏移', 'shadowY', -750, false)}
                {length('模糊半径', 'shadowBlur', 0, false)}
                {length('扩散距离', 'shadowSpread', -750, false)}
              </>
            ),
          },
          {
            key: 'font',
            label: '字体',
            children: (
              <>
                {color('文字颜色', 'color')}
                {choice('字体', 'fontFamily', {
                  'sans-serif': '无衬线',
                  serif: '衬线',
                  monospace: '等宽',
                })}
                {length('字号', 'fontSize', 1, false)}
                {choice('字重', 'fontWeight', {
                  '400': '常规',
                  '500': '中等',
                  '600': '半粗',
                  '700': '粗体',
                })}
                {choice('对齐', 'textAlign', { left: '居左', center: '居中', right: '居右' })}
                {length('行高', 'lineHeight', 1, false)}
                {length('字间距', 'letterSpacing', -750, false)}
                {choice('字形', 'fontStyle', { normal: '常规', italic: '斜体' })}
                {choice('装饰', 'textDecoration', {
                  none: '无',
                  underline: '下划线',
                  'line-through': '删除线',
                })}
              </>
            ),
          },
          {
            key: 'margin',
            label: '外边距',
            children: box(
              '外边距',
              edges.map((k) => 'margin' + k),
              true,
            ),
          },
          {
            key: 'padding',
            label: '内边距',
            children: box(
              '内边距',
              edges.map((k) => 'padding' + k),
            ),
          },
          {
            key: 'radius',
            label: '圆角',
            children: box(
              '圆角',
              corners.map((k) => 'border' + k + 'Radius'),
            ),
          },
          {
            key: 'border',
            label: '边框',
            children: (
              <>
                {choice('线型', 'borderStyle', {
                  solid: '实线',
                  dashed: '虚线',
                  dotted: '点线',
                  none: '无',
                })}
                {length('线宽', 'borderWidth', 0, false)}
                {color('边框颜色', 'borderColor')}
              </>
            ),
          },
        ]}
      />
    </ElementPanel>
  );
}
