import React from 'react';
import { Empty } from 'antd';
import { useDesign, WidgetTypes } from '../context';
import Drag from '../../components/Drag';
import { Wrapper, WidgetItemStyled, CollapseStyled, PanelStyled } from './index.styled';

export type CompositePanelProps = {};
const groups = [
  ['business', '业务类'],
  ['scene', '场景类'],
  ['functions', '功能类'],
] as const;

const CompositePanel: React.FC<CompositePanelProps> = () => {
  const { initialWidgets, onChangeState } = useDesign();
  return (
    <Wrapper>
      <CollapseStyled defaultActiveKey={['1', '2', '3']}>
        {groups.map(([type, title], index) => {
          const widgets = initialWidgets.filter(
            (item) => item.visible !== false && (item.type ?? 'functions') === type,
          );
          return (
            <PanelStyled header={title} key={String(index + 1)}>
              {widgets.length ? (
                <Drag
                  initialList={widgets}
                  render={({ item }: { item: WidgetTypes }) => (
                    <WidgetItemStyled>
                      {item.icon ? (
                        <img className="icon" src={item.icon} alt="" draggable={false} />
                      ) : (
                        <svg
                          className="icon"
                          viewBox="0 0 32 32"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          aria-hidden="true"
                        >
                          <rect x="6" y="6" width="20" height="20" rx="3" />
                          <path d="M2 9v14M30 9v14M7 21l6-6 4 4 3-3 5 5" />
                          <circle cx="20" cy="12" r="1.5" />
                        </svg>
                      )}
                      <div className="name">{item.name}</div>
                    </WidgetItemStyled>
                  )}
                  onDragStart={(e) =>
                    onChangeState({
                      isDragging: true,
                      widgetName: e.dataTransfer.getData('widgetName'),
                    })
                  }
                  onDragEnd={() => onChangeState({ isDragging: false, widgetName: '' })}
                />
              ) : (
                <Empty description="暂无数据" />
              )}
            </PanelStyled>
          );
        })}
      </CollapseStyled>
    </Wrapper>
  );
};
export default CompositePanel;
