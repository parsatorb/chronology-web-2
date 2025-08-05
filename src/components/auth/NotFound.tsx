import React from 'react';
import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center h-screen space-y-4">
      <span>404 <br/>Not all those who wander are lost <br/> But it seems we are</span>
      <Link to="/" className="px-4 py-2 rounded bg-foreground hover:bg-accent text-background hover:text-foreground">
        Take me home
      </Link>
    </div>
  );
}
