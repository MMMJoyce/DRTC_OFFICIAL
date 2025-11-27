import React from 'react';
import { useSimulationContext } from '../../context/SimulationContext';
import { SANDBOX_TASKS } from '../../constants';

interface SummaryProps {
    onRestart: () => void;
}

const SimulationSummary: React.FC<SummaryProps> = ({ onRestart }) => {
    const { state } = useSimulationContext();
    const { actions, completedSandboxTasks } = state;

    const actionCounts = actions.reduce((acc, action) => {
        acc[action.type] = (acc[action.type] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const newPatients = actionCounts['create_patient'] || 0;
    const reportsRun = actionCounts['run_report'] || 0;
    
    const totalActions = actions.length;

    const badges = [];
    if (newPatients >= 1) badges.push({ name: 'Patient Pioneer', icon: '👥' });
    if (reportsRun >= 3) badges.push({ name: 'Reporting Rockstar', icon: '📊' });
    if ((actionCounts['post_payment'] || 0) > 0) badges.push({ name: 'Ledger Legend', icon: '💵' });
    
    const totalSteps = SANDBOX_TASKS.reduce((sum, task) => sum + task.steps.length, 0);
    const completedStepsCount = Object.values(completedSandboxTasks).flat().filter(Boolean).length;
    const score = totalSteps > 0 ? Math.round((completedStepsCount / totalSteps) * 100) : 0;


    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl p-8 max-w-2xl w-full">
                <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">Simulation Complete!</h1>
                <p className="text-center text-gray-500 mb-8">Here's a summary of your performance.</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="bg-blue-50 p-4 rounded-lg text-center">
                        <div className="text-4xl font-bold text-blue-600">{totalActions}</div>
                        <div className="text-sm text-blue-800">Actions Performed</div>
                    </div>
                     <div className="bg-green-50 p-4 rounded-lg text-center">
                        <div className="text-4xl font-bold text-green-600">{score}<span className="text-2xl">%</span></div>
                        <div className="text-sm text-green-800">Guide Completion</div>
                        <div className="text-xs text-gray-500 mt-1">{completedStepsCount} / {totalSteps} steps completed</div>
                    </div>
                </div>

                <div className="mb-8">
                    <h3 className="font-semibold text-lg mb-4 text-gray-700">Badges Earned</h3>
                    {badges.length > 0 ? (
                        <div className="flex flex-wrap gap-4">
                            {badges.map(badge => (
                                <div key={badge.name} className="flex items-center bg-yellow-100 text-yellow-800 px-4 py-2 rounded-full font-semibold">
                                    <span className="text-2xl mr-2">{badge.icon}</span>
                                    {badge.name}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-gray-500">No badges earned this time. Keep practicing!</p>
                    )}
                </div>

                <div>
                    <h3 className="font-semibold text-lg mb-4 text-gray-700">Activity History</h3>
                    <div className="bg-gray-50 rounded-lg p-4 max-h-40 overflow-y-auto text-sm">
                       {actions.length > 0 ? (
                            <ul className="space-y-2">
                                {actions.map((action, index) => (
                                    <li key={index} className="flex justify-between">
                                        <span className="text-gray-800 capitalize">{action.type.replace(/_/g, ' ')}</span>
                                        <span className="text-gray-400">{new Date(action.timestamp).toLocaleTimeString()}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-gray-500 text-center py-4">
                                No actions recorded for this session. Please try again and make sure to complete each required step.
                            </p>
                        )}
                    </div>

                    <div className="mt-6 bg-yellow-50 border border-yellow-200 p-4 rounded-lg text-center text-sm text-yellow-800">
                        <p>📸 <span className="font-semibold">Reminder:</span> Please take a screenshot of your Activity Summary and upload it to TalentLMS as proof of completion.</p>
                    </div>
                </div>
                
                <div className="mt-8 text-center">
                    <button onClick={onRestart} className="bg-blue-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-blue-700 transition-transform transform hover:scale-105">
                        Restart Simulation
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SimulationSummary;