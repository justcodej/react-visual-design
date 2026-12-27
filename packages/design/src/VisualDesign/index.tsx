import React from 'react';
import { createForm, onFormValuesChange } from '@formily/core';
import { Button, ConfigProvider, Input, message } from 'antd';
import zhCN from 'antd/lib/locale/zh_CN';
import { CloudUploadOutlined } from '@ant-design/icons';
import { CSSTransition } from 'react-transition-group';
import { SettingsAnimationStyled } from '../global.styled';
import { rules } from './SettingsPanel/schema-field';
import BasisLayout from './BasisLayout';
import CompositePanel from './CompositePanel';
import SettingsPanel from './SettingsPanel';
import ComponentTreeWidget from './ComponentTreeWidget';
import ViewportPanel from './ViewportPanel';
import VisualDesignContext, {
  VisualDesignStateTypes,
  initialState,
  MessageEventDataProps,
  VisualDesignProps,
  SelectedItemTypes,
} from './context';
import { ModalStyled } from './index.styled';

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

class VisualDesign extends React.Component<VisualDesignProps, VisualDesignStateTypes> {
  private sequence = 0;
  private checking = false;
  private settings = React.createRef<HTMLDivElement>();
  private disposed = false;

  private fields = (item: SelectedItemTypes) =>
    this.props.initialWidgets.find((w) => w.en === item.name)?.schema ?? [];

  private values = (item: SelectedItemTypes) =>
    clone({
      ...Object.fromEntries(this.fields(item).map((f) => [f.key, f.default])),
      ...item.data,
    });

  private formFor = (active: SelectedItemTypes) => {
    const form = createForm({
      initialValues: this.values(active),
      effects: () => {
        onFormValuesChange((form) => {
          const data = clone(form.values);
          this.setState((prev) => ({
            selectedList: prev.selectedList.map((item) =>
              item.id === active.id ? { ...item, data } : item,
            ),
          }));
        });
      },
    });
    return form;
  };
  state: VisualDesignStateTypes = { ...initialState, selectedList: clone(this.props.template) };

  componentDidMount() {
    this.disposed = false;
    this.createFormData();
  }

  componentWillUnmount() {
    this.disposed = true;
  }

  createFormData = () => {
    const active = this.state.selectedList[this.state.activeIndex];
    this.setState({ formData: active ? this.formFor(active) : undefined });
  };

  // Use the same Formily rules for saved blocks which have not been opened yet.
  private async validateItem(index: number) {
    const { activeIndex, formData, selectedList } = this.state;
    const item = selectedList[index];
    if (!item) return true;
    const mounted = activeIndex === index && formData && !this.state.isPreviewing;
    const form = mounted ? formData : createForm({ initialValues: this.values(item) });
    if (!mounted) {
      for (const field of this.fields(item))
        form.createField({ name: field.key, validator: rules(field) });
    }
    try {
      await form.submit();
      return true;
    } catch (error) {
      if (this.disposed) return false;
      if (!Array.isArray(error)) {
        message.error('表单校验失败，请检查组件配置');
        return false;
      }
      this.setState({ settingsTab: 'fields' });
      const showErrors = () => {
        this.state.formData?.submit().catch(() => {});
        requestAnimationFrame(() =>
          this.settings.current
            ?.querySelector('[class*="-error-help"]')
            ?.scrollIntoView({ block: 'nearest' }),
        );
      };
      if (!mounted)
        this.setState(
          { activeIndex: index, isPreviewing: false, formData: this.formFor(item) },
          showErrors,
        );
      else
        requestAnimationFrame(() =>
          this.settings.current
            ?.querySelector('[class*="-error-help"]')
            ?.scrollIntoView({ block: 'nearest' }),
        );
      message.error({
        key: 'visual-design-invalid',
        content: error[0]?.messages?.[0] || '请检查组件配置',
      });
      return false;
    } finally {
      if (!mounted) form.onUnmount();
    }
  }

  private async validated(action: () => void, all = false) {
    if (this.checking || this.props.loading) return;
    this.checking = true;
    try {
      const { activeIndex, selectedList } = this.state;
      if (!(await this.validateItem(activeIndex))) return;
      if (all)
        for (let i = 0; i < selectedList.length; i++) {
          if (i !== activeIndex && !(await this.validateItem(i))) return;
        }
      if (!this.disposed) action();
    } finally {
      this.checking = false;
    }
  }

  onChangeState = (
    state: Partial<
      Pick<VisualDesignStateTypes, 'isDragging' | 'isPreviewing' | 'widgetName' | 'settingsTab'>
    >,
  ) => {
    this.setState((prev) => ({ ...prev, ...state }));
  };

  onClickEditItem = ({ activeIndex }: MessageEventDataProps) => {
    if (!this.state.selectedList[activeIndex] || activeIndex === this.state.activeIndex) return;
    return this.validated(() => this.select(this.state.selectedList, activeIndex));
  };

  private select(selectedList: SelectedItemTypes[], activeIndex: number) {
    const item = selectedList[activeIndex];
    this.setState({
      selectedList,
      activeIndex,
      isPreviewing: false,
      isDragging: false,
      widgetName: '',
      settingsTab: 'fields',
      formData: item ? this.formFor(item) : undefined,
    });
  }

  onClickDelete = ({ activeIndex }: MessageEventDataProps) => {
    if (this.checking || this.props.loading || !this.state.selectedList[activeIndex]) return;
    const selectedList = this.state.selectedList.slice();
    selectedList.splice(activeIndex, 1);
    this.select(selectedList, 0);
  };

  private pinned = (item?: SelectedItemTypes) =>
    this.props.initialWidgets.some((widget) => widget.pinnedTop && widget.en === item?.name);

  onDropAddItem = ({ activeIndex, widgetName }: MessageEventDataProps) => {
    const widget = this.props.initialWidgets.find(
      (w) => w.en === widgetName && w.visible !== false,
    );
    if (!widget || activeIndex < 0 || activeIndex > this.state.selectedList.length) return;
    return this.validated(() => {
      const selectedList = this.state.selectedList.slice();
      if (widget.pinnedTop && selectedList.some(this.pinned)) {
        message.warning('页面已存在置顶组件');
        return;
      }
      if (widget.pinnedTop) activeIndex = 0;
      else if (this.pinned(selectedList[0])) activeIndex = Math.max(1, activeIndex);
      selectedList.splice(activeIndex, 0, {
        id: 'new-' + ++this.sequence,
        name: widget.en,
        data: clone(widget.data),
      });
      this.select(selectedList, activeIndex);
    });
  };

  onMove = (from: number, to: number) => {
    const selectedList = this.state.selectedList.slice();
    if (this.checking || !selectedList[from] || !selectedList[to]) return;
    if (this.pinned(selectedList[from])) return;
    if (this.pinned(selectedList[0])) to = Math.max(1, to);
    const selected = selectedList[this.state.activeIndex];
    selectedList.splice(to, 0, selectedList.splice(from, 1)[0]);
    this.setState({ selectedList, activeIndex: selectedList.indexOf(selected), isDragging: false });
  };

  handleSubmit = () =>
    this.validated(() => {
      if (!this.props.title.trim()) {
        message.error('请输入模版名称');
        return;
      }
      this.props.onOk(this.state.selectedList);
    }, true);

  render() {
    const { title, open, loading, onTitleChange, onCancel, afterClose, initialWidgets } =
      this.props;
    const { selectedList, activeIndex, isPreviewing } = this.state;
    const schema = initialWidgets.find((w) => w.en === selectedList[activeIndex]?.name)?.schema;
    return (
      <ConfigProvider locale={zhCN}>
        <SettingsAnimationStyled />
        <ModalStyled
          width="100vw"
          open={open}
          destroyOnClose
          footer={null}
          closable={false}
          mask={false}
          onCancel={onCancel}
          afterClose={afterClose}
          styles={{ content: { padding: 0, borderRadius: 0 } }}
        >
          <VisualDesignContext.Provider
            value={{
              ...this.props,
              ...this.state,
              schema,
              onDropAddItem: this.onDropAddItem,
              onClickEditItem: this.onClickEditItem,
              onChangeState: this.onChangeState,
              onClickDelete: this.onClickDelete,
              onMove: this.onMove,
            }}
          >
            <BasisLayout
              title="VisualDesign"
              actions={
                <div>
                  <Input
                    aria-label="模版名称"
                    placeholder="请输入模版名称"
                    maxLength={80}
                    style={{ width: 260, marginRight: 10 }}
                    value={title}
                    onChange={(e) => onTitleChange(e.target.value)}
                  />
                  <Button style={{ marginRight: 10 }} onClick={onCancel}>
                    关闭
                  </Button>
                  <Button
                    type="primary"
                    onClick={this.handleSubmit}
                    disabled={loading || !selectedList.length}
                    icon={<CloudUploadOutlined />}
                    loading={loading}
                  >
                    保存
                  </Button>
                </div>
              }
            >
              <CompositePanel />
              <ViewportPanel>
                <ComponentTreeWidget />
              </ViewportPanel>
              <CSSTransition
                nodeRef={this.settings}
                in={!isPreviewing}
                timeout={200}
                unmountOnExit
                classNames="settings-transition"
              >
                <SettingsPanel ref={this.settings} />
              </CSSTransition>
            </BasisLayout>
          </VisualDesignContext.Provider>
        </ModalStyled>
      </ConfigProvider>
    );
  }
}
export default VisualDesign;
