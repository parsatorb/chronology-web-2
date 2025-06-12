import { Rnd } from 'react-rnd';
import { RouterOutputs } from '@/shared/types/Router.types';
import { TaskView } from '../tasks/TaskView';

type PanelType = RouterOutputs['panels']['getAll'][number];

interface WindowViewProps {
  panel: PanelType;
}

export function WindowView({ panel }: WindowViewProps) {
  return (
    <div className="relative w-full h-full min-h-[400px]">
      {panel.tasks.length === 0 ? (
        <p className="text-muted-foreground">No tasks in this panel.</p>
      ) : (
        panel.tasks.map((panelTask, index) => (
          <Rnd
            key={panelTask.task.id}
            default={{
              x: 10 + (index * 20),
              y: 10 + (index * 20),
              width: 400,
              height: 300,
            }}
            minWidth={200}
            minHeight={150}
            bounds="parent"
            className="border rounded-lg shadow-lg bg-card flex flex-col h-full"
          >
            <div className="p-2 bg-primary text-primary-foreground rounded-t-lg cursor-move flex justify-between items-center">
              <h3 className="text-sm font-semibold">{panelTask.task.name}</h3>
              {/* Add close/minimize/maximize buttons here if needed */}
            </div>
            <div className="flex-grow overflow-auto p-4">
              {/* Render TaskContainer for each task */}
              <TaskView task={panelTask.task} />
            </div>
          </Rnd>
        ))
      )}
    </div>
  );
}
