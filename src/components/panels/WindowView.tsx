import { Rnd, DraggableData, RndResizeCallback, RndDragCallback } from 'react-rnd';
import { RouterOutputs } from '@/shared/types/Router.types';
import { TaskView } from '../tasks/TaskView';
import { EditableTaskName } from '../ui/EditableTaskName';
import { DeleteTaskButton } from '../ui/DeleteTaskButton';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { setWindowLayout, WindowLayout } from '@/store/features/ui/uiSlice';

type PanelType = RouterOutputs['panels']['getAll'][number];

interface WindowViewProps {
  panel: PanelType;
}

export function WindowView({ panel }: WindowViewProps) {
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const dispatch = useDispatch();
  const windowLayouts = useSelector((state: RootState) => state.ui.windowLayouts[panel.id] || {});

  const handleDragStop: RndDragCallback = (e, data) => {
    const { x, y } = data;
    const taskId = (e.currentTarget as HTMLElement).dataset.taskId;
    if (taskId) {
      const currentLayout = windowLayouts[taskId] || { width: 400, height: 300 };
      dispatch(setWindowLayout({ panelId: panel.id, taskId, layout: { ...currentLayout, x, y } }));
    }
  };

  const handleResizeStop: RndResizeCallback = (e, direction, ref, delta, position) => {
    const taskId = (e.currentTarget as HTMLElement).dataset.taskId;
    if (taskId) {
      const { x, y } = position;
      const width = parseInt(ref.style.width);
      const height = parseInt(ref.style.height);
      dispatch(setWindowLayout({ panelId: panel.id, taskId, layout: { x, y, width, height } }));
    }
  };

  return (
    <div className="relative w-full h-full min-h-[400px]">
      {panel.tasks.length === 0 ? (
        <p className="text-muted-foreground ml-20 mt-20">No tasks in this panel.</p>
      ) : (
        panel.tasks.map((panelTask, index) => {
          const storedLayout = windowLayouts[panelTask.task.id];
          const defaultLayout = {
            x: 10 + (index * 20),
            y: 10 + (index * 20),
            width: 400,
            height: 300,
          };
          const initialLayout = storedLayout || defaultLayout;

          return (
            <Rnd
              key={panelTask.task.id}
              data-task-id={panelTask.task.id}
              default={initialLayout}
              position={{ x: initialLayout.x, y: initialLayout.y }}
              size={{ width: initialLayout.width, height: initialLayout.height }}
              minWidth={200}
              minHeight={150}
              bounds="parent"
              className={`border rounded-lg shadow-lg bg-card flex flex-col flex-grow h-full ${activeTaskId === panelTask.task.id ? 'z-10' : 'z-0'}`}
              onDragStart={() => setActiveTaskId(panelTask.task.id)}
              onResizeStart={() => setActiveTaskId(panelTask.task.id)}
              onClick={() => setActiveTaskId(panelTask.task.id)}
              // onDragStop={handleDragStop}
              onResizeStop={handleResizeStop}
            >
              {/* Header */}
              <div className={`pl-2 pt-2 rounded-t-lg cursor-move flex justify-between items-center w-full border-b-2 border-b-muted-foreground ${activeTaskId === panelTask.task.id ? 'bg-muted' : ''}`}>
                <div className='w-60'>
                  <EditableTaskName task={panelTask.task} panel_id={panel.id} />
                </div>
                <DeleteTaskButton taskId={panelTask.task.id} panelId={panel.id} className="h-6 w-6 mr-2" />
              </div>
              {/* Render TaskContainer for each task */}
              <TaskView task={panelTask.task} />
            </Rnd>
          );
        })
      )}
    </div>
  );
}
