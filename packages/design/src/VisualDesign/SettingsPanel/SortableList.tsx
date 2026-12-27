import React, { useState, type ReactNode } from 'react';
import { HolderOutlined } from '@ant-design/icons';
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const motion = { duration: 220, easing: 'cubic-bezier(.2,.75,.3,1)' };
type RenderItem<T> = (item: T, index: number, handle: ReactNode, remove: () => void) => ReactNode;

function Row({
  id,
  label,
  disabled,
  children,
}: {
  id: number;
  label: string;
  disabled: boolean;
  children: (handle: ReactNode) => ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled, transition: motion });
  return (
    <div
      ref={setNodeRef}
      className="design-sort-row"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.25 : 1,
      }}
    >
      {children(
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          className="design-sort-handle"
          disabled={disabled}
          aria-label={label}
          title="拖动排序"
        >
          <HolderOutlined />
        </button>,
      )}
    </div>
  );
}

export function SortableList<T>({
  items,
  onChange,
  children,
  grid = false,
  tail,
  label,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  children: RenderItem<T>;
  grid?: boolean;
  tail?: ReactNode;
  label: string;
}) {
  // Keep keys local to the editor. Titles and URLs can be duplicated or edited.
  const [order, setOrder] = useState<number[]>([]);
  const [active, setActive] = useState<number>();
  const ids = order.slice(0, items.length);
  let next = Math.max(0, ...ids);
  while (ids.length < items.length) ids.push(++next);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const index = active === undefined ? -1 : ids.indexOf(active);
  function finish({ active, over }: DragEndEvent) {
    setActive(undefined);
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(Number(active.id)),
      to = ids.indexOf(Number(over.id));
    if (from < 0 || to < 0) return;
    setOrder(arrayMove(ids, from, to));
    onChange(arrayMove(items, from, to));
  }
  function remove(i: number) {
    setOrder(ids.filter((_, n) => n !== i));
    onChange(items.filter((_, n) => n !== i));
  }
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={grid ? undefined : [restrictToVerticalAxis]}
      accessibility={{
        screenReaderInstructions: {
          draggable: '按空格开始排序，方向键移动，再按空格放下，Esc 取消。',
        },
      }}
      onDragStart={({ active }) => setActive(Number(active.id))}
      onDragCancel={() => setActive(undefined)}
      onDragEnd={finish}
    >
      <SortableContext
        items={ids}
        strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}
      >
        <div className={grid ? 'design-sort-grid' : 'design-sort-list'}>
          {items.map((item, i) => (
            <Row
              key={ids[i]}
              id={ids[i]}
              disabled={items.length < 2}
              label={'拖动排序：' + label + ' ' + (i + 1)}
            >
              {(handle) => children(item, i, handle, () => remove(i))}
            </Row>
          ))}
          {tail}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={motion} zIndex={1100}>
        {index >= 0 ? (
          <div className="design-sort-overlay" aria-hidden="true">
            {children(
              items[index],
              index,
              <span className="design-sort-handle">
                <HolderOutlined />
              </span>,
              () => {},
            )}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
