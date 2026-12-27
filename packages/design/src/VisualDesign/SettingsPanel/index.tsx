import React, { useMemo } from 'react';
import { Button, Empty, Tabs } from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import { Form } from '@formily/antd-v5/lib/form';
import { ElementSettings } from './ElementSettings';
import { useDesign } from '../context';
import SchemaField, { buildSchema } from './schema-field';
import { Wrapper, Header, SettingsGlobalStyled, FormLayoutStyled } from './index.styled';

const SettingsPanel = React.forwardRef<HTMLDivElement>((_, ref) => {
  const { schema, formData, activeIndex, selectedList, settingsTab, onChangeState } = useDesign();
  const fields = useMemo(() => schema && buildSchema(schema), [schema]);
  const item = selectedList[activeIndex];
  return (
    <Wrapper ref={ref}>
      <SettingsGlobalStyled />
      <Header>
        <Tabs
          activeKey={settingsTab}
          onChange={(key) => {
            if (ref && typeof ref !== 'function' && ref.current) ref.current.scrollTop = 0;
            onChangeState({ settingsTab: key === 'element' ? 'element' : 'fields' });
          }}
          items={[
            { key: 'fields', label: '配置属性' },
            { key: 'element', label: '元素配置', disabled: !item },
          ]}
        />
        <Button
          aria-label="关闭属性面板"
          icon={<CloseOutlined />}
          onClick={() => onChangeState({ isPreviewing: true })}
        />
      </Header>
      {fields && formData && item ? (
        <>
          <div hidden={settingsTab !== 'fields'}>
            <Form form={formData} key={item.id} onAutoSubmitFailed={() => {}}>
              <FormLayoutStyled labelCol={6} wrapperCol={18}>
                <SchemaField schema={fields} />
              </FormLayoutStyled>
            </Form>
          </div>
          {settingsTab === 'element' && <ElementSettings key={item.id} />}
        </>
      ) : (
        <Empty style={{ marginTop: 140 }} description="暂无数据" />
      )}
    </Wrapper>
  );
});
export default SettingsPanel;
