import React, { useMemo } from 'react';
import { Button, Empty } from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import { Form } from '@formily/antd-v5/lib/form';
import { useDesign } from '../context';
import SchemaField, { buildSchema } from './schema-field';
import { Wrapper, Header, SettingsGlobalStyled, FormLayoutStyled } from './index.styled';

const SettingsPanel = React.forwardRef<HTMLDivElement>((_, ref) => {
  const { schema, formData, activeIndex, selectedList, onChangeState } = useDesign();
  const fields = useMemo(() => schema && buildSchema(schema), [schema]);
  const item = selectedList[activeIndex];
  return (
    <Wrapper ref={ref}>
      <SettingsGlobalStyled />
      <Header>
        <div>配置属性</div>
        <Button
          aria-label="关闭属性面板"
          icon={<CloseOutlined />}
          onClick={() => onChangeState({ isPreviewing: true })}
        />
      </Header>
      {fields && formData && item ? (
        <Form form={formData} key={item.id} onAutoSubmitFailed={() => {}}>
          <FormLayoutStyled labelCol={6} wrapperCol={18}>
            <SchemaField schema={fields} />
          </FormLayoutStyled>
        </Form>
      ) : (
        <Empty style={{ marginTop: 140 }} description="暂无数据" />
      )}
    </Wrapper>
  );
});
export default SettingsPanel;
