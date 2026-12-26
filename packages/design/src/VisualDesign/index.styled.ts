import styled from 'styled-components';
import { Modal, type ModalProps } from 'antd';

export const ModalStyled: React.ComponentType<ModalProps> = styled(Modal)`
  top: 0;
  max-width: none;
  padding-bottom: 0;

  .ant-modal-body {
    padding: 0;
  }
`;
