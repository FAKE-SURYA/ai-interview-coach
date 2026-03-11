
import React, { useState } from 'react';

interface RoleSelectorProps {
  onStart: (role: string) => void;
}

const RoleSelector: React.FC<RoleSelectorProps> = ({ onStart }) => {
  const [role, setRole] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (role.trim()) {
      onStart(role.trim());
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full animate-fade-in">
      <h2 className="text-2xl font-semibold mb-4 text-center">What job role are you interviewing for?</h2>
      <p className="text-gray-400 mb-6 text-center max-w-md">Enter a role like "Frontend React Engineer" or "Data Scientist" to get started.</p>
      <form onSubmit={handleSubmit} className="w-full max-w-md flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="e.g., Senior Software Engineer"
          className="flex-grow px-4 py-3 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-shadow"
          required
        />
        <button
          type="submit"
          disabled={!role.trim()}
          className="px-6 py-3 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
        >
          Start Interview
        </button>
      </form>
    </div>
  );
};

export default RoleSelector;
