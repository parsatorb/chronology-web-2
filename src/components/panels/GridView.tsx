import { RouterOutputs } from '@/shared/types/Router.types';
import { TaskView } from '../tasks/TaskView';

type PanelType = RouterOutputs['panels']['getAll'][number];

interface GridViewProps {
  panel: PanelType;
}

export function GridView({ panel }: GridViewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 ">
      {panel.tasks.length === 0 ? (
        <p className="text-muted-foreground mx-auto col-span-full">No tasks in this panel.</p>
      ) : (
        panel.tasks.map((panelTask) => (
          <div key={panelTask.task.id} className="border rounded-lg p-4 bg-card">
            <h3 className="text-lg font-semibold mb-2">{panelTask.task.name}</h3>
            {/* Render TaskContainer for each task */}
            <TaskView task={panelTask.task} />
          </div>
        ))
      )}
    </div>
  );
}
