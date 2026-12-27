import styled, { createGlobalStyle } from 'styled-components';
import { FormLayout } from '@formily/antd-v5/lib/form-layout';

export const Wrapper = styled.div`
  width: 500px;
  overflow-y: auto;
  background-color: #fff;
  border-left: 1px solid #d9d9d9;
`;

export const Header = styled.div`
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  z-index: 10;
  padding: 0 20px;
  .ant-tabs-nav {
    margin: 0 !important;
  }
  .ant-tabs-nav::before {
    border: 0 !important;
  }
  .ant-tabs-tab {
    font-size: 16px;
    padding: 18px 0;
  }
  font-size: 16px;
  line-height: 30px;
  background-color: #fff;
  border-bottom: 1px solid #f0f0f0;
  .anticon {
    cursor: pointer;
  }
  .anticon:hover {
    color: #333;
  }
`;

export const SettingsGlobalStyled = createGlobalStyle`
  .design-sort-list { display: grid; gap: 8px; margin-bottom: 8px; }
  .design-sort-grid { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-start; }
  .design-sort-row { min-width: 0; }
  .design-sort-handle {
    display: inline-flex; align-items: center; justify-content: center;
    width: 28px; height: 26px; font-size: 18px; border: 0; padding: 0;
    border-radius: 4px; cursor: grab; touch-action: none; color: #667085;
    background: transparent; user-select: none;
  }
  .design-sort-handle:hover, .design-sort-handle:focus-visible {
    color: #1677ff; background: #e6f4ff;
  }
  .design-sort-handle:disabled { cursor: default; opacity: .35; background: transparent; }
  .design-sort-handle:active { cursor: grabbing; }
  .design-sort-overlay {
    pointer-events: none; background: white; border-radius: 6px;
    box-shadow: 0 0 0 1px #1677ff, 0 8px 24px #16325230;
  }
  .design-sort-image { position: relative; width: 82px; background: #fff; border-radius: 5px; }
  .design-sort-image .design-sort-handle {
    position: absolute; z-index: 1; top: 0; left: 0; width: 24px; height: 24px;
    background: rgba(0,0,0,.6); color: white;
  }
  .design-sort-image .wfm .file-list { margin: 0; }
  .design-sort-image .wfm .file-list-item { margin: 0; }
  .mb-10 {
    margin-bottom: 10px;
  }
`;

export const FormLayoutStyled = styled(FormLayout)`
  padding: 5px;
`;

export const ElementPanel = styled.div`
  padding: 0 16px 24px;
  font-size: 13px;
  .element-info,
  .element-line {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 46px;
    border-bottom: 1px solid #f0f0f0;
  }
  .element-info {
    justify-content: space-between;
    color: #777;
  }
  .element-line > span:first-child {
    flex: 1;
    min-width: 84px;
  }
  .element-controls,
  .element-line > .ant-input-number-group-wrapper {
    width: 60%;
  }
  .element-controls > .ant-select,
  .ant-color-picker-trigger {
    width: 100%;
  }
  .ant-color-picker-trigger {
    justify-content: flex-start;
    padding-left: 10px;
  }
  .element-line > .ant-btn:disabled {
    visibility: hidden;
  }
  .length-field,
  .opacity-field {
    display: flex;
    align-items: center;
  }
  .length-field .ant-input-number {
    flex: 1;
    border-radius: 6px 0 0 6px;
  }
  .length-field .ant-select {
    width: 76px;
    margin-left: -1px;
  }
  .length-field .ant-select-selector {
    border-radius: 0 6px 6px 0 !important;
  }
  .opacity-field .ant-slider {
    flex: 1;
    margin-right: 15px;
  }
  .ant-collapse-item {
    border-bottom: 1px solid #eee !important;
  }
  .ant-collapse-header {
    align-items: center !important;
    min-height: 45px;
  }
  .ant-collapse-content-box {
    padding: 0 4px 8px 16px !important;
  }
`;
