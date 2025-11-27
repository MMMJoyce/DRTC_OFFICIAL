import React from 'react';
import { useSimulationContext } from '../../context/SimulationContext';
import { ToothStatus } from '../../types';

const TreatmentPlanner: React.FC = () => {
    const { state, dispatch } = useSimulationContext();
    const { patients, selectedPatientId } = state;
    const patient = patients.find(p => p.id === selectedPatientId);

    if (!patient) {
        return <div className="p-4 text-gray-600">Please select a patient from the Family File to view their treatment plan.</div>;
    }

    const plannedTreatments = patient.chart.filter(t => t.status === ToothStatus.TreatmentPlanned);

    const handlePrintEstimate = () => {
        dispatch({ type: 'LOG_ACTION', payload: { type: 'print_estimate', details: { patientId: patient.id } } });
        alert('Simulated: Printing treatment plan estimate...');
    };

    const totals = plannedTreatments.reduce((acc, treatment) => {
        const fee = treatment.fee || 0;
        const insCoverage = patient.primaryInsurance?.coveragePercentage || 0;
        const insEst = fee * (insCoverage / 100);
        const patientPortion = fee - insEst;

        acc.totalFee += fee;
        acc.totalInsEst += insEst;
        acc.totalPatientPortion += patientPortion;
        return acc;
    }, { totalFee: 0, totalInsEst: 0, totalPatientPortion: 0 });

    return (
        <div className="bg-white h-full shadow-lg rounded-md overflow-hidden flex flex-col">
            <div className="p-2 border-b flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-700">Treatment Planner - {patient.firstName} {patient.lastName}</h2>
                <button onClick={handlePrintEstimate} className="px-3 py-1 bg-blue-500 text-white rounded text-xs">Print Estimate</button>
            </div>
            <div className="flex-grow overflow-auto p-2">
                {plannedTreatments.length > 0 ? (
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Tooth</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Procedure</th>
                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Fee</th>
                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Insurance Est.</th>
                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Patient Portion</th>
                                <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 uppercase">Accepted</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {plannedTreatments.map((treatment) => {
                                const fee = treatment.fee || 0;
                                const insCoverage = patient.primaryInsurance?.coveragePercentage || 0;
                                const insEst = fee * (insCoverage / 100);
                                const patientPortion = fee - insEst;

                                return (
                                    <tr key={treatment.toothNumber}>
                                        <td className="px-4 py-2">{treatment.toothNumber}</td>
                                        <td className="px-4 py-2">{treatment.procedure}</td>
                                        <td className="px-4 py-2 text-right">${fee.toFixed(2)}</td>
                                        <td className="px-4 py-2 text-right text-green-600">${insEst.toFixed(2)}</td>
                                        <td className="px-4 py-2 text-right font-bold">${patientPortion.toFixed(2)}</td>
                                        <td className="px-4 py-2 text-center"><input type="checkbox" className="h-4 w-4 text-blue-600 border-gray-300 rounded" /></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot className="bg-gray-100 font-bold">
                            <tr>
                                <td colSpan={2} className="px-4 py-2 text-right">Totals:</td>
                                <td className="px-4 py-2 text-right">${totals.totalFee.toFixed(2)}</td>
                                <td className="px-4 py-2 text-right">${totals.totalInsEst.toFixed(2)}</td>
                                <td className="px-4 py-2 text-right">${totals.totalPatientPortion.toFixed(2)}</td>
                                <td></td>
                            </tr>
                        </tfoot>
                    </table>
                ) : (
                    <div className="p-4 text-center text-gray-500">No treatment planned for this patient.</div>
                )}
            </div>
        </div>
    );
};

export default TreatmentPlanner;