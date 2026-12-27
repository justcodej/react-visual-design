import { createContext, ReactNode, useContext } from 'react';
import type { Form } from '@formily/core';

export interface Field {
  key: string;
  label: string;
  type: 'images' | 'number' | 'switch' | 'text' | 'target' | 'color' | 'entries' | 'regions';
  default: string | string[] | number | boolean | Array<Record<string, string | number>>;
  min?: number;
  max?: number;
}
export interface WidgetTypes {
  en: string;
  type?: 'business' | 'scene' | 'functions';
  name: string;
  icon?: string;
  visible?: boolean;
  pinnedTop?: boolean;
  schema: Field[];
  data: Record<string, any>;
}
export type SelectedItemTypes = { id: string; name: string; data: Record<string, any> };
export type VisualDesignProps = {
  title: string;
  open: boolean;
  loading?: boolean;
  template: SelectedItemTypes[];
  initialWidgets: WidgetTypes[];
  onTitleChange: (value: string) => void;
  onOk: (selectedList: SelectedItemTypes[]) => void;
  onCancel: () => void;
  afterClose?: () => void;
  previewUrl?: string;
  pageUrl?: string;
  resolveImage?: (url: string) => string;
  images?: (urls: string[], change: (urls: string[]) => void, max: number) => ReactNode;
};
export type VisualDesignStateTypes = {
  activeIndex: number;
  settingsTab: 'fields' | 'element';
  isDragging: boolean;
  widgetName: string;
  selectedList: SelectedItemTypes[];
  isPreviewing: boolean;
  formData?: Form;
};
export const initialState: VisualDesignStateTypes = {
  activeIndex: 0,
  settingsTab: 'fields',
  isDragging: false,
  selectedList: [],
  widgetName: '',
  isPreviewing: false,
};
export type MessageEventDataProps = {
  activeIndex: number;
  widgetName?: string;
  from?: number;
};
export type MessageChildDataProps = MessageEventDataProps;
export type MessageEventProps = {
  method: 'onDropAddItem' | 'onClickEditItem' | 'onClickDelete' | 'onChangeState';
  data: MessageEventDataProps;
};
export type VisualDesignContextTypes = VisualDesignStateTypes &
  VisualDesignProps & {
    schema?: Field[];
    onChangeState: (
      state: Partial<
        Pick<VisualDesignStateTypes, 'isDragging' | 'isPreviewing' | 'widgetName' | 'settingsTab'>
      >,
    ) => void;
    onDropAddItem: (data: MessageEventDataProps) => void;
    onClickEditItem: (data: MessageEventDataProps) => void;
    onClickDelete: (data: MessageEventDataProps) => void;
    onMove: (from: number, to: number) => void;
  };
const VisualDesignContext = createContext<VisualDesignContextTypes | null>(null);
export function useDesign() {
  const value = useContext(VisualDesignContext);
  if (!value) throw new Error('Missing VisualDesign provider');
  return value;
}
export default VisualDesignContext;
