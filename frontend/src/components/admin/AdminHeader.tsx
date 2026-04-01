import React from 'react';

interface AdminHeaderProps {
  title: string;
  description: string;
}

/**
 * Admin page header component
 */
export const AdminHeader: React.FC<AdminHeaderProps> = ({ title, description }) => {
  return (
    <div className="flex flex-col space-y-2">
      <h1 className="text-3xl font-bold text-white">{title}</h1>
      <p className="text-zinc-400">{description}</p>
    </div>
  );
};
