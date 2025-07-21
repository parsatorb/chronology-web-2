import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function AdminMenu() {
  return (
    <div className="w-full space-y-2">
      <h1 className="text-sm font-semibold">
        Admin
      </h1>
      <div className="space-y-0">
        {/* Admin menu items will go here */}
        <Link to="/admin" className="w-full">
          <Button variant="ghost" className="w-full justify-start">
            Admin Console
          </Button>
        </Link>
      </div>
    </div>
  );
}
