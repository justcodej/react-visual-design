import React, { FC, PropsWithChildren } from 'react';
import { Button, Popover, QRCode, Tooltip, message } from 'antd';
import { EyeOutlined, QrcodeOutlined, FormatPainterOutlined } from '@ant-design/icons';
import { useDesign } from '../context';
import { Wrapper, Container, ControlsBarStyled } from './index.styled';

const ViewportPanel: FC<PropsWithChildren> = ({ children }) => {
  const { onChangeState, isPreviewing, pageUrl } = useDesign();
  const handleClickPreview = () => {
    onChangeState({ isPreviewing: !isPreviewing });
    if (!isPreviewing && pageUrl) message.info('建议使用手机扫码预览');
  };
  const action = isPreviewing ? '返回编辑' : '在线预览';
  return (
    <Wrapper>
      <ControlsBarStyled>
        <div>
          <Button.Group size="small">
            <Popover
              content={
                pageUrl ? (
                  <QRCode value={new URL(pageUrl, location.href).href} />
                ) : (
                  '保存模版后可扫码预览'
                )
              }
              placement="leftTop"
            >
              <Tooltip title="扫码预览">
                <Button aria-label="扫码预览" size="small" icon={<QrcodeOutlined />} />
              </Tooltip>
            </Popover>
            <Tooltip title={action}>
              <Button
                aria-label={action}
                size="small"
                onClick={handleClickPreview}
                icon={isPreviewing ? <FormatPainterOutlined /> : <EyeOutlined />}
              />
            </Tooltip>
          </Button.Group>
        </div>
      </ControlsBarStyled>
      <Container>{children}</Container>
    </Wrapper>
  );
};
export default ViewportPanel;
