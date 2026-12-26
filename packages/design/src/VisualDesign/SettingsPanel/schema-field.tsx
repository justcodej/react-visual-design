import React from 'react';
import { createSchemaField, ISchema } from '@formily/react';
import { FormItem } from '@formily/antd-v5/lib/form-item';
import { Switch } from '@formily/antd-v5/lib/switch';
import { NumberPicker } from '@formily/antd-v5/lib/number-picker';
import { Input } from 'antd';
import { Field, useDesign } from '../context';

function Images({
  value = [],
  onChange,
  max,
}: {
  value?: string[];
  onChange: (urls: string[]) => void;
  max: number;
}) {
  const { images } = useDesign();
  if (images) return <>{images(value, onChange, max)}</>;
  return (
    <Input.TextArea
      placeholder="每行一个图片地址"
      value={value.join('\n')}
      onChange={(e) => onChange(e.target.value ? e.target.value.split('\n') : [])}
    />
  );
}

const SchemaField: React.FC<{ schema: ISchema }> = createSchemaField({
  components: { FormItem, Images, Switch, NumberPicker, Input },
});
export default SchemaField;

export function rules(field: Field) {
  const { type, min, max, label } = field;
  return (value: unknown) => {
    if (type === 'images') {
      const list = Array.isArray(value) ? value : [];
      if (list.length < (min ?? 0)) return '请至少选择' + min + '张' + label;
      if (list.length > (max ?? 20)) return '最多选择' + (max ?? 20) + '张' + label;
      if (
        list.some(
          (url) =>
            typeof url !== 'string' ||
            !url.trim() ||
            url.length > 2048 ||
            /^(?!https?:)[a-z]+:/i.test(url.trim()),
        )
      )
        return '请检查图片地址';
    } else if (type === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '请输入' + label;
      if (min != null && value < min) return label + '不能小于' + min;
      if (max != null && value > max) return label + '不能大于' + max;
    } else if (type === 'switch' && typeof value !== 'boolean') return '请选择' + label;
    else if (type === 'text' && (typeof value !== 'string' || value.length > 2000))
      return '请输入不超过2000字的文本';
    return '';
  };
}

export function buildSchema(fields: Field[]): ISchema {
  const properties: Record<string, ISchema> = {};
  for (const f of fields) {
    const component = { images: 'Images', number: 'NumberPicker', switch: 'Switch', text: 'Input' }[
      f.type
    ];
    properties[f.key] = {
      type:
        f.type === 'images'
          ? 'array'
          : f.type === 'switch'
            ? 'boolean'
            : f.type === 'number'
              ? 'number'
              : 'string',
      title: <span>{f.label}</span>,
      'x-decorator': 'FormItem',
      'x-decorator-props': { asterisk: f.type === 'number' || (f.type === 'images' && !!f.min) },
      'x-component': component,
      'x-component-props':
        f.type === 'images' ? { max: f.max ?? 20 } : f.type === 'number' ? { controls: true } : {},
      'x-validator': rules(f),
    };
  }
  return { type: 'object', properties };
}
