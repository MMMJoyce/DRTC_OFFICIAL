import React, { useState } from 'react';
import { useSimulationContext } from '../../context/SimulationContext';
import { SANDBOX_TASKS as tasks } from '../../constants';

const SandboxGuide: React.FC = () => {
    const { state, dispatch } = useSimulationContext();
    const [activeTaskIndex, setActiveTaskIndex] = useState<number | null>(0);

    const toggleStep = (taskIndex: number, stepIndex: number) => {
        dispatch({ type: 'TOGGLE_SANDBOX_STEP', payload: { taskIndex, stepIndex } });
    };
    
    const handleToggleTask = (index: number) => {
        setActiveTaskIndex(prevIndex => prevIndex === index ? null : index);
    }

    return (
        <aside className="w-72 bg-gray-100 border-l border-gray-300 p-4 flex-shrink-0 flex flex-col">
            <h2 className="text-lg font-bold text-gray-800 border-b pb-2 mb-4">Sandbox Guide</h2>
            <p className="text-sm text-gray-600 mb-4">
                <strong>Click each category header below</strong> to reveal a guided activity. Follow the steps to master key workflows.
            </p>
            <div className="flex-grow overflow-y-auto space-y-2">
                {tasks.map((task, taskIndex) => (
                    <div key={taskIndex} className="bg-white rounded-md border border-gray-200">
                        <button 
                          onClick={() => handleToggleTask(taskIndex)}
                          className="w-full text-left p-3 font-semibold text-gray-700 flex justify-between items-center hover:bg-gray-50"
                        >
                            <span>{task.title}</span>
                             <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform ${activeTaskIndex === taskIndex ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                        {activeTaskIndex === taskIndex && (
                            <div className="p-3 border-t">
                                <p className="text-xs text-gray-700 mb-4">
                                  <strong>Complete the following steps to learn this key workflow. Check off each item as you go to track your progress.</strong>
                                </p>
                                <ul className="space-y-3">
                                    {task.steps.map((step, stepIndex) => (
                                        <li key={stepIndex} className="flex items-start">
                                            <input
                                                type="checkbox"
                                                id={`task-${taskIndex}-step-${stepIndex}`}
                                                checked={state.completedSandboxTasks[taskIndex]?.[stepIndex] || false}
                                                onChange={() => toggleStep(taskIndex, stepIndex)}
                                                className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer flex-shrink-0"
                                                aria-label={`Mark step ${stepIndex + 1} as complete`}
                                            />
                                            <label htmlFor={`task-${taskIndex}-step-${stepIndex}`} className={`ml-3 text-sm text-gray-700 ${state.completedSandboxTasks[taskIndex]?.[stepIndex] ? 'line-through text-gray-500' : ''} cursor-pointer`}
                                              dangerouslySetInnerHTML={{ __html: step.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }}
                                            />
                                        </li>
                                    ))}
                                </ul>
                                {state.completedSandboxTasks[taskIndex]?.every(Boolean) && (
                                    <div className="mt-4 p-3 bg-green-100 text-green-800 rounded-lg text-center font-semibold">
                                        🎉 Great job! Task complete!
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </aside>
    );
};

export default SandboxGuide;