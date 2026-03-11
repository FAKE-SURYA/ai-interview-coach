
import React, { useState, useCallback } from 'react';
import RoleSelector from './components/RoleSelector';
import InterviewScreen from './components/InterviewScreen';
import { generateInterviewQuestions } from './services/geminiService';
import LoadingSpinner from './components/LoadingSpinner';

const App: React.FC = () => {
  const [jobRole, setJobRole] = useState<string>('');
  const [questions, setQuestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleStartInterview = useCallback(async (role: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const generatedQuestions = await generateInterviewQuestions(role);
      setQuestions(generatedQuestions);
      setJobRole(role);
    } catch (err) {
      setError('Failed to generate interview questions. Please check your API key and try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  const handleRestart = () => {
    setJobRole('');
    setQuestions([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-cyan-400">AI Interview Coach</h1>
          <p className="text-gray-400 mt-2">Practice your interview skills with real-time feedback.</p>
        </header>
        
        <main className="bg-gray-800 rounded-lg shadow-2xl p-6 md:p-8 min-h-[60vh] flex flex-col">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center flex-grow">
              <LoadingSpinner />
              <p className="mt-4 text-lg text-gray-300">Generating your personalized interview...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center text-center flex-grow">
              <p className="text-red-400 text-lg">{error}</p>
              <button
                onClick={() => handleStartInterview(jobRole)}
                className="mt-4 px-6 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-md transition-colors"
              >
                Retry
              </button>
            </div>
          ) : jobRole && questions.length > 0 ? (
            <InterviewScreen questions={questions} jobRole={jobRole} onRestart={handleRestart} />
          ) : (
            <RoleSelector onStart={handleStartInterview} />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
