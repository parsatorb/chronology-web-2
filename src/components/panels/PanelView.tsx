import { useAppSelector } from '@/hooks/redux';
import { useTRPC } from '@/utils/trpc';
import { useQuery } from '@tanstack/react-query';
import { GridView } from '@/components/panels/GridView';
import { ListView } from '@/components/panels/ListView';
import { WindowView } from '@/components/panels/WindowView';

interface PanelViewProps {
  panelId: string;
}

export function PanelView({ panelId }: PanelViewProps) {
  const trpc = useTRPC();

  const panelViewMode = useAppSelector((state) => state.ui.panelViewMode);
  const { data: panel, isLoading: isPanelLoading } = useQuery(
    trpc.panels.getById.queryOptions({ id: panelId })
  )

  if (isPanelLoading) {
    return <div className="flex-1 p-6 text-center text-muted-foreground">Loading panel...</div>;
  }

  if (!panel) {
    return <div className="flex-1 p-6 text-center text-destructive">Panel not found.</div>;
  }

  let CurrentViewComponent;
  switch (panelViewMode) {
    case 'grid':
      CurrentViewComponent = GridView;
      break;
    case 'list':
      CurrentViewComponent = ListView;
      break;
    case 'window':
      CurrentViewComponent = WindowView;
      break;
    default:
      CurrentViewComponent = ListView; // Default to Listview
  }

  return (
    <CurrentViewComponent panel={panel} />
  );
}
