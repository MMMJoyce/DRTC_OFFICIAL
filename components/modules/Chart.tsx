import React, { useState, useEffect } from 'react';
import { useSimulationContext } from '../../context/SimulationContext';
import { ToothStatus, ToothState, LedgerEntry } from '../../types';
import { TREATMENTS } from '../../constants';

// Procedures considered to be restorative or existing work.
const RESTORATIVE_PROCEDURES = [
    'Crown', 'Composite Filling', 'Amalgam Filling', 'Bridge Abutment', 'RCT'
];

const ToothHoverInfo: React.FC<{
    toothData: ToothState,
    position: { x: number, y: number }
}> = ({ toothData, position }) => {
    const style: React.CSSProperties = {
        position: 'fixed',
        top: position.y + 15,
        left: position.x + 15,
        pointerEvents: 'none',
        zIndex: 50,
    };

    return (
        <div style={style} className="p-2 bg-gray-800 text-white text-xs rounded-md shadow-lg transition-opacity duration-200">
            <p><strong>Tooth:</strong> {toothData.toothNumber}</p>
            <p><strong>Status:</strong> {toothData.status}</p>
            {toothData.procedure && <p><strong>Procedure:</strong> {toothData.procedure}</p>}
            {toothData.notes && <p className="max-w-xs"><strong>Notes:</strong> {toothData.notes}</p>}
        </div>
    );
};


// Odontogram with selection highlighting
const Odontogram: React.FC<{
    chartData: ToothState[],
    onToothClick: (tooth: number) => void,
    selectedToothNumber: number | null
    onToothMouseEnter: (e: React.MouseEvent, toothNumber: number) => void;
    onToothMouseLeave: () => void;
    onToothDragStart: (e: React.DragEvent, toothNumber: number) => void;
    onToothDragOver: (e: React.DragEvent, toothNumber: number) => void;
    onToothDrop: (e: React.DragEvent, toothNumber: number) => void;
    onToothDragEnd: () => void;
    dragOverTooth: number | null;
}> = ({ chartData, onToothClick, selectedToothNumber, onToothMouseEnter, onToothMouseLeave, onToothDragStart, onToothDragOver, onToothDrop, onToothDragEnd, dragOverTooth }) => {
    const teethRows = [
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
        [32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17]
    ];
    
    const getToothState = (toothNumber: number) => chartData.find(t => t.toothNumber === toothNumber);

    const getToothColor = (toothState?: ToothState) => {
        if (!toothState) return 'bg-white';
        switch (toothState.status) {
            case ToothStatus.Completed: return 'bg-blue-500 text-white';
            case ToothStatus.TreatmentPlanned: return 'bg-red-500 text-white';
            case ToothStatus.Existing: return 'bg-gray-400 text-white';
            case ToothStatus.Restorative: return 'bg-green-500 text-white';
            case ToothStatus.Missing: return 'bg-gray-800 text-gray-500';
            default: return 'bg-white';
        }
    };
    
    return (
        <div className="bg-blue-50 p-4 rounded-lg">
            {teethRows.map((row, rowIndex) => (
                <div key={rowIndex} className={`flex ${rowIndex === 0 ? 'justify-start' : 'justify-end flex-row-reverse'} mb-2`}>
                    {row.map(toothNumber => {
                        const toothState = getToothState(toothNumber);
                        const isDraggable = toothState?.status === ToothStatus.TreatmentPlanned;
                        const isDropTarget = dragOverTooth === toothNumber && toothState?.status !== ToothStatus.Missing;

                        return (
                             <div key={toothNumber} onClick={() => onToothClick(toothNumber)}
                                onMouseEnter={(e) => onToothMouseEnter(e, toothNumber)}
                                onMouseLeave={onToothMouseLeave}
                                draggable={isDraggable}
                                onDragStart={(e) => onToothDragStart(e, toothNumber)}
                                onDragOver={(e) => onToothDragOver(e, toothNumber)}
                                onDrop={(e) => onToothDrop(e, toothNumber)}
                                onDragEnd={onToothDragEnd}
                                className={`w-10 h-10 border flex items-center justify-center transition-all 
                                    ${getToothColor(toothState)} 
                                    ${selectedToothNumber === toothNumber ? 'border-yellow-400 border-2 shadow-lg scale-110' : 'border-gray-400'}
                                    ${isDraggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}
                                    ${isDropTarget ? 'outline-2 outline-dashed outline-green-500' : ''}
                                `}>
                                {toothNumber}
                            </div>
                        );
                    })}
                </div>
            ))}
        </div>
    );
};

// Sidebar for editing tooth details
const ToothEditSidebar: React.FC<{
    tooth: ToothState;
    onSave: (toothData: ToothState) => void;
    onCancel: () => void;
}> = ({ tooth, onSave, onCancel }) => {
    const [formData, setFormData] = useState<ToothState>(tooth);

    useEffect(() => {
        setFormData(tooth);
    }, [tooth]);
    
    const handleInputChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLTextAreaElement | HTMLInputElement>) => {
        const { name, value } = e.target;

        if (name === 'procedure') {
            const selectedTreatment = TREATMENTS.find(t => t.name === value);
            const needsSurface = ['Composite Filling', 'Amalgam Filling'].includes(value);
            const newFee = selectedTreatment ? selectedTreatment.fee : undefined;

            setFormData(prev => ({
                ...prev,
                procedure: value === '' ? undefined : value,
                fee: newFee,
                surface: needsSurface ? prev.surface : undefined,
            }));
        } else if (name === 'fee') {
            // When the fee is manually edited, use stricter validation.
            if (value === '') {
                setFormData(prev => ({ ...prev, fee: undefined }));
            } else {
                // Use Number() for stricter parsing. It returns NaN for "123a" instead of 123.
                const numericValue = Number(value);
                if (!isNaN(numericValue)) {
                    setFormData(prev => ({ ...prev, fee: numericValue }));
                }
                // If input is not a valid number, we don't update state,
                // causing the input to snap back to the last valid value on re-render.
            }
        } else {
            setFormData(prev => ({...prev, [name]: value === '' ? undefined : value }));
        }
    };

    const handleStatusClick = (status: ToothStatus) => {
        setFormData(prev => {
            const newState = { ...prev, status };

            // Determine if the procedure should be cleared based on the new status.
            let shouldClearProcedure = false;

            const canHaveProcedure = [
                ToothStatus.Completed,
                ToothStatus.TreatmentPlanned,
                ToothStatus.Existing,
                ToothStatus.Restorative,
            ].includes(status);

            if (!canHaveProcedure) {
                // Statuses like 'Healthy' or 'Missing' can't have procedures.
                shouldClearProcedure = true;
            } else {
                const isRestorativeOnlyStatus = status === ToothStatus.Existing || status === ToothStatus.Restorative;
                const isNonRestorativeProcedure = newState.procedure && !RESTORATIVE_PROCEDURES.includes(newState.procedure);

                if (isRestorativeOnlyStatus && isNonRestorativeProcedure) {
                    // If switching to a restorative-only status with an incompatible procedure, clear it.
                    shouldClearProcedure = true;
                }
            }

            if (shouldClearProcedure) {
                newState.procedure = undefined;
                newState.fee = undefined;
                newState.surface = undefined;
            }
            
            return newState;
        });
    };
    
    const procedureRequiresSurface = ['Composite Filling', 'Amalgam Filling'].includes(formData.procedure || '');

    const showProcedureSection = [
        ToothStatus.Completed,
        ToothStatus.TreatmentPlanned,
        ToothStatus.Existing,
        ToothStatus.Restorative,
    ].includes(formData.status);

    let availableProcedures = TREATMENTS;
    if (formData.status === ToothStatus.Existing || formData.status === ToothStatus.Restorative) {
        availableProcedures = TREATMENTS.filter(t => RESTORATIVE_PROCEDURES.includes(t.name));
    }


    return (
        <div className="flex flex-col h-full">
            <h3 className="font-bold text-gray-800">Editing Tooth #{formData.toothNumber}</h3>
            <div className="mt-4 space-y-4 flex-grow overflow-y-auto pr-2">
                <div>
                    <label className="text-sm font-semibold text-gray-600 block mb-2">Status</label>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                        {Object.values(ToothStatus).map(status => (
                            <button key={status} onClick={() => handleStatusClick(status)}
                                className={`p-2 rounded-md border-2 transition-colors ${formData.status === status ? 'bg-blue-600 text-white border-blue-600' : 'bg-gray-200 border-gray-200 hover:border-blue-500'}`}>
                                {status}
                            </button>
                        ))}
                    </div>
                </div>

                {showProcedureSection && (
                    <>
                         <div>
                            <label htmlFor="procedure" className="text-sm font-semibold text-gray-600 block mb-1">Procedure</label>
                            <select id="procedure" name="procedure" value={formData.procedure || ''} onChange={handleInputChange}
                                className="w-full p-2 border border-gray-300 rounded-md text-sm">
                                <option value="">None</option>
                                {availableProcedures.map(proc => <option key={proc.name} value={proc.name}>{proc.name}</option>)}
                            </select>
                        </div>
                        
                         <div>
                            <label htmlFor="fee" className="text-sm font-semibold text-gray-600 block mb-1">Fee</label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">$</span>
                                <input
                                    id="fee"
                                    name="fee"
                                    type="number"
                                    value={formData.fee ?? ''}
                                    onChange={handleInputChange}
                                    className="w-full p-2 pl-7 border border-gray-300 rounded-md text-sm"
                                    placeholder="0.00"
                                    disabled={!formData.procedure}
                                />
                            </div>
                        </div>

                        {procedureRequiresSurface && (
                            <div>
                                <label htmlFor="surface" className="text-sm font-semibold text-gray-600 block mb-1">Surface</label>
                                <select id="surface" name="surface" value={formData.surface || ''} onChange={handleInputChange}
                                    className="w-full p-2 border border-gray-300 rounded-md text-sm">
                                    <option value="">Select Surface...</option>
                                    <option value="Occlusal">Occlusal (O)</option>
                                    <option value="Buccal">Buccal (B)</option>
                                    <option value="Lingual">Lingual (L)</option>
                                    <option value="Mesial">Mesial (M)</option>
                                    <option value="Distal">Distal (D)</option>
                                </select>
                            </div>
                        )}
                    </>
                )}

                <div>
                    <label htmlFor="notes" className="text-sm font-semibold text-gray-600 block mb-1">Notes</label>
                    <textarea id="notes" name="notes" value={formData.notes || ''} onChange={handleInputChange}
                        className="w-full p-2 border border-gray-300 rounded-md h-32 text-sm"
                        placeholder="Add clinical notes for this tooth..."
                    />
                </div>
            </div>
            <div className="mt-4 pt-4 border-t space-y-2">
                 <button onClick={() => onSave(formData)} className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm font-medium">
                    Save Changes
                </button>
                 <button onClick={onCancel} className="w-full px-4 py-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 text-sm font-medium">
                    Cancel
                </button>
            </div>
        </div>
    );
};


const PostChargeFromChartModal: React.FC<{
    data: { description: string; code: string; fee: number };
    onClose: () => void;
    onPostCharge: (entryData: Omit<LedgerEntry, 'id' | 'balance' | 'payment' | 'writeOff'>) => void;
}> = ({ data, onClose, onPostCharge }) => {
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [fee, setFee] = useState(data.fee.toString());

    const handleConfirm = () => {
        onPostCharge({
            date: date,
            code: data.code,
            description: data.description,
            charge: Number(fee),
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                <h2 className="text-xl font-bold text-gray-800 mb-2">Post Charge to Ledger?</h2>
                <p className="text-sm text-gray-600 mb-4">The procedure <span className="font-semibold">"{data.description}"</span> was marked as complete. Would you like to add the charge to the patient's ledger?</p>
                <div className="space-y-4">
                     <div>
                        <label className="block text-sm font-medium text-gray-700">Charge Date</label>
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 input-field" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Fee</label>
                        <input type="number" value={fee} onChange={e => setFee(e.target.value)} className="mt-1 input-field" />
                    </div>
                </div>
                <div className="mt-6 flex justify-end space-x-3">
                    <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 text-sm font-medium">
                        Not Now
                    </button>
                    <button type="button" onClick={handleConfirm} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium">
                        Post Charge
                    </button>
                </div>
            </div>
        </div>
    );
};


const Chart: React.FC = () => {
    const { state, dispatch } = useSimulationContext();
    const { patients, selectedPatientId } = state;
    const patient = patients.find(p => p.id === selectedPatientId);
    const [selectedToothNumber, setSelectedToothNumber] = useState<number | null>(null);
    const [chargePromptData, setChargePromptData] = useState<{ description: string; code: string; fee: number; } | null>(null);
    const [hoveredToothInfo, setHoveredToothInfo] = useState<{ toothData: ToothState, position: { x: number, y: number } } | null>(null);
    const [dragOverTooth, setDragOverTooth] = useState<number | null>(null);

    const handleToothClick = (toothNumber: number) => {
        setSelectedToothNumber(toothNumber);
    };
    
    const handleSaveChanges = (updatedTooth: ToothState) => {
        if (!patient) return;

        const originalTooth = patient.chart.find(t => t.toothNumber === updatedTooth.toothNumber);
        const originalStatus = originalTooth?.status;
        const newStatus = updatedTooth.status;

        // Dispatch the chart update first
        dispatch({ type: 'UPDATE_CHART', payload: { patientId: patient.id, toothState: updatedTooth } });
        dispatch({ type: 'LOG_ACTION', payload: { type: 'update_chart', details: { patientId: patient.id, tooth: updatedTooth.toothNumber, status: updatedTooth.status } } });
        
        // Check if we should prompt to add a charge to the ledger
        const shouldPromptForCharge =
            (newStatus === ToothStatus.Completed || newStatus === ToothStatus.Restorative) &&
            newStatus !== originalStatus &&
            updatedTooth.procedure &&
            updatedTooth.fee && updatedTooth.fee > 0;

        if (shouldPromptForCharge) {
            setChargePromptData({
                description: `${updatedTooth.procedure} - Tooth #${updatedTooth.toothNumber}`,
                code: TREATMENTS.find(t => t.name === updatedTooth.procedure)?.code || 'N/A',
                fee: updatedTooth.fee,
            });
        }

        setSelectedToothNumber(null);
    };

    const handleCancel = () => {
        setSelectedToothNumber(null);
    };
    
    const handlePostCharge = (entry: Omit<LedgerEntry, 'id' | 'balance' | 'payment' | 'writeOff'>) => {
        if (!patient) return;
        dispatch({
            type: 'ADD_LEDGER_ENTRY',
            payload: {
                patientId: patient.id,
                entry: { ...entry, payment: 0, writeOff: 0 },
            },
        });
        dispatch({ type: 'LOG_ACTION', payload: { type: 'add_ledger_from_chart', details: { patientId: patient.id, charge: entry.charge } } });
        dispatch({ type: 'ADD_TOAST', payload: { message: `Charge of $${entry.charge.toFixed(2)} posted to ledger.`, type: 'success' } });
        setChargePromptData(null);
    };

    const handleToothMouseEnter = (e: React.MouseEvent, toothNumber: number) => {
        if (!patient) return;
        const toothData = patient.chart.find(t => t.toothNumber === toothNumber);
        if (toothData) {
            setHoveredToothInfo({ toothData, position: { x: e.clientX, y: e.clientY } });
        }
    };

    const handleToothMouseLeave = () => {
        setHoveredToothInfo(null);
    };

    const handleToothDragStart = (e: React.DragEvent, toothNumber: number) => {
        setHoveredToothInfo(null); // Hide tooltip on drag
        e.dataTransfer.setData("sourceToothNumber", toothNumber.toString());
    };

    const handleToothDragOver = (e: React.DragEvent, toothNumber: number) => {
        e.preventDefault();
        const sourceToothNumber = e.dataTransfer.getData("sourceToothNumber");
        if (sourceToothNumber && Number(sourceToothNumber) !== toothNumber) {
            setDragOverTooth(toothNumber);
        }
    };

    const handleToothDrop = (e: React.DragEvent, targetToothNumber: number) => {
        e.preventDefault();
        setDragOverTooth(null);
        if (!patient) return;
        
        const sourceToothNumber = Number(e.dataTransfer.getData("sourceToothNumber"));
        if (!sourceToothNumber || sourceToothNumber === targetToothNumber) return;

        const targetToothState = patient.chart.find(t => t.toothNumber === targetToothNumber);
        if (targetToothState?.status === ToothStatus.Missing) {
             dispatch({ type: 'ADD_TOAST', payload: { message: 'Cannot move treatment to a missing tooth.', type: 'warning' }});
            return;
        }

        dispatch({
            type: 'MOVE_PLANNED_TREATMENT',
            payload: { patientId: patient.id, sourceToothNumber, targetToothNumber }
        });
        dispatch({ type: 'LOG_ACTION', payload: { type: 'move_treatment_plan', details: { from: sourceToothNumber, to: targetToothNumber } } });
        dispatch({ type: 'ADD_TOAST', payload: { message: `Treatment plan moved from tooth #${sourceToothNumber} to #${targetToothNumber}.`, type: 'info' } });
    };

    const handleToothDragEnd = () => {
        setDragOverTooth(null);
    };


    if (!patient) {
        return <div className="p-4 text-gray-600">Please select a patient from the Family File to view their chart.</div>;
    }

    const selectedToothData = selectedToothNumber
        ? patient.chart.find(t => t.toothNumber === selectedToothNumber) || { toothNumber: selectedToothNumber, status: ToothStatus.Healthy }
        : null;

    return (
        <div className="bg-white h-full shadow-lg rounded-md overflow-hidden flex">
            <div className="w-3/4 p-4 flex flex-col">
                <h2 className="text-lg font-bold text-gray-700 mb-4">Chart - {patient.firstName} {patient.lastName}</h2>
                <div className="flex-grow flex items-center justify-center">
                    <Odontogram 
                        chartData={patient.chart} 
                        onToothClick={handleToothClick} 
                        selectedToothNumber={selectedToothNumber}
                        onToothMouseEnter={handleToothMouseEnter}
                        onToothMouseLeave={handleToothMouseLeave}
                        onToothDragStart={handleToothDragStart}
                        onToothDragOver={handleToothDragOver}
                        onToothDrop={handleToothDrop}
                        onToothDragEnd={handleToothDragEnd}
                        dragOverTooth={dragOverTooth}
                    />
                </div>
                {hoveredToothInfo && <ToothHoverInfo {...hoveredToothInfo} />}
            </div>
            <aside className="w-1/4 bg-gray-50 border-l p-4">
                {selectedToothData ? (
                    <ToothEditSidebar tooth={selectedToothData} onSave={handleSaveChanges} onCancel={handleCancel} />
                ) : (
                    <div>
                        <h3 className="font-bold text-gray-800">Tooth Details</h3>
                        <p className="mt-4 text-gray-500 text-sm">Click on a tooth to view and edit its details.</p>
                        <p className="mt-2 text-gray-500 text-sm">Hover over a tooth to see quick info. Drag and drop red planned treatments to move them.</p>
                        <div className="mt-6">
                            <h4 className="font-bold text-gray-800 mb-2">Legend</h4>
                            <ul className="space-y-1 text-xs">
                                <li className="flex items-center"><div className="w-4 h-4 bg-blue-500 mr-2 rounded-sm"></div> Completed - Blue</li>
                                <li className="flex items-center"><div className="w-4 h-4 bg-red-500 mr-2 rounded-sm"></div> Treatment Planned - Red</li>
                                <li className="flex items-center"><div className="w-4 h-4 bg-gray-400 mr-2 rounded-sm"></div> Existing Work - Gray</li>
                                <li className="flex items-center"><div className="w-4 h-4 bg-green-500 mr-2 rounded-sm"></div> Restorative - Green</li>
                                <li className="flex items-center"><div className="w-4 h-4 bg-gray-800 mr-2 rounded-sm"></div> Missing - Black</li>
                                <li className="flex items-center"><div className="w-4 h-4 bg-white border mr-2 rounded-sm"></div> Healthy/Unrestored - White</li>
                            </ul>
                        </div>
                    </div>
                )}
            </aside>
            {chargePromptData && (
                <PostChargeFromChartModal
                    data={chargePromptData}
                    onClose={() => setChargePromptData(null)}
                    onPostCharge={handlePostCharge}
                />
            )}
        </div>
    );
};

export default Chart;