import React from "react";

interface TableProps {
  children: React.ReactNode;
  className?: string;
}

export const Table: React.FC<TableProps> = ({ children, className = "" }) => (
  <table className={`min-w-full bg-card rounded-2xl shadow overflow-hidden ${className}`}>{children}</table>
);

export const TableHeader: React.FC<TableProps> = ({ children, className = "" }) => (
  <thead className={`bg-muted ${className}`}>{children}</thead>
);

export const TableBody: React.FC<TableProps> = ({ children, className = "" }) => (
  <tbody className={`${className}`}>{children}</tbody>
);

interface TableRowProps {
  children: React.ReactNode;
  className?: string;
}

export const TableRow: React.FC<TableRowProps> = ({ children, className = "" }) => (
  <tr className={`border-t ${className}`}>{children}</tr>
);

interface TableHeadProps {
  children: React.ReactNode;
  className?: string;
}

export const TableHead: React.FC<TableHeadProps> = ({ children, className = "" }) => (
  <th className={`p-2 text-left font-medium text-muted-foreground ${className}`}>{children}</th>
);

interface TableCellProps {
  children: React.ReactNode;
  className?: string;
}

export const TableCell: React.FC<TableCellProps> = ({ children, className = "" }) => (
  <td className={`p-2 ${className}`}>{children}</td>
);
