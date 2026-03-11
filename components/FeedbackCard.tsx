
import React from 'react';
import type { Feedback } from '../types';

interface FeedbackCardProps {
  feedback: Feedback;
}

const FeedbackItem: React.FC<{ title: string; content: string }> = ({ title, content }) => (
  <div>
    <h4 className="text-md font-semibold text-cyan-400">{title}</h4>
    <p className="text-gray-300 mt-1">{content}</p>
  </div>
);

const FeedbackCard: React.FC<FeedbackCardProps> = ({ feedback }) => {
  return (
    <div className="w-full bg-gray-900 rounded-lg p-6 animate-fade-in border border-gray-700">
      <h3 className="text-xl font-bold mb-4 text-white">Feedback Analysis</h3>
      <div className="space-y-4">
        <FeedbackItem title="Clarity & Conciseness" content={feedback.clarity} />
        <FeedbackItem title="Technical Accuracy" content={feedback.accuracy} />
        <FeedbackItem title="Completeness / Structure" content={feedback.completeness} />
        <FeedbackItem title="Overall Impression" content={feedback.overall} />
      </div>
    </div>
  );
};

export default FeedbackCard;
