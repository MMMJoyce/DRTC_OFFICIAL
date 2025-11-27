import React, { useState, useMemo } from 'react';
import { useSimulationContext } from '../../context/SimulationContext';
import { LedgerEntry, Patient } from '../../types';
import { TREATMENTS } from '../../constants';

const Ledger: React.FC = () => {
    const { state, dispatch } = useSimulationContext();
    const { patients, selectedPatientId } = state;
    const patient = patients.find(p => p.id === selectedPatientId);
    const [modal, setModal] = useState<'payment' | 'charge' | 'writeoff' | 'claim' | null>(null);
    const [sortConfig, setSortConfig] = useState<{ key: keyof LedgerEntry | 'balance'; direction: 'ascending' | 'descending' }>({ key: 'date', direction: 'ascending' });
    const [filters, setFilters] = useState({
        startDate: '',
        endDate: '',
        type: 'all' // 'all', 'charges', 'payments', 'writeoffs'
    });

    const paymentTypeIcons: Record<'Credit Card' | 'Check' | 'Cash', string> = {
        'Credit Card': '💳',
        'Check': '📝',
        'Cash': '💵',
    };

    if (!patient) {
        return <div className="p-4 text-gray-600">Please select a patient from the Family File to view their ledger.</div>;
    }

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const clearFilters = () => {
        setFilters({ startDate: '', endDate: '', type: 'all' });
    };

    const requestSort = (key: keyof LedgerEntry | 'balance') => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };
    
    const getSortIcon = (key: keyof LedgerEntry | 'balance') => {
        if (!sortConfig || sortConfig.key !== key) {
            return <span className="text-gray-300">↕</span>;
        }
        return sortConfig.direction === 'ascending' ? '▲' : '▼';
    };

    // Calculate full ledger with running balance before filtering/sorting for display
    let runningBalance = 0;
    const ledgerWithBalance = patient.ledger.map(entry => {
        runningBalance += entry.charge - entry.payment - entry.writeOff;
        return { ...entry, balance: runningBalance };
    });

    const sortedAndFilteredLedger = useMemo(() => {
        let items = [...ledgerWithBalance];

        // Apply filters
        if (filters.startDate) {
            const startDate = new Date(filters.startDate);
            startDate.setHours(0,0,0,0);
            items = items.filter(item => {
                const itemDate = new Date(item.date);
                itemDate.setHours(0,0,0,0);
                return itemDate >= startDate;
            });
        }
        if (filters.endDate) {
            const endDate = new Date(filters.endDate);
            endDate.setHours(23,59,59,999);
            items = items.filter(item => {
                const itemDate = new Date(item.date);
                return itemDate <= endDate;
            });
        }
        if (filters.type !== 'all') {
            items = items.filter(item => {
                if (filters.type === 'charges') return item.charge > 0;
                if (filters.type === 'payments') return item.payment > 0;
                if (filters.type === 'writeoffs') return item.writeOff > 0;
                return true;
            });
        }

        // Apply sorting
        items.sort((a, b) => {
            const { key, direction } = sortConfig;
            const valA = a[key as keyof typeof a];
            const valB = b[key as keyof typeof b];

            let comparison = 0;
            if (valA === null || valA === undefined) comparison = -1;
            else if (valB === null || valB === undefined) comparison = 1;
            else if (key === 'date') {
                const dateA = new Date(a.date).getTime();
                const dateB = new Date(b.date).getTime();
                comparison = dateA > dateB ? 1 : (dateA < dateB ? -1 : 0);
            } else if (typeof valA === 'string' && typeof valB === 'string') {
                comparison = valA.localeCompare(valB);
            } else if (typeof valA === 'number' && typeof valB === 'number') {
                comparison = valA > valB ? 1 : (valA < valB ? -1 : 0);
            }
            
            return direction === 'ascending' ? comparison : -comparison;
        });
        
        return items;
    }, [ledgerWithBalance, filters, sortConfig]);

    const calculateAging = (ledger: LedgerEntry[]) => {
        const aging = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };
        const today = new Date(new Date().getFullYear(), 9, 31); // Use October 31st of current year for consistent simulation results

        let totalCredits = ledger.reduce((acc, entry) => acc + entry.payment + entry.writeOff, 0);
        
        const charges = ledger
            .filter(e => e.charge > 0)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()); // Oldest first

        for (const charge of charges) {
            if (totalCredits >= charge.charge) {
                totalCredits -= charge.charge; // This credit is applied to this charge
            } else {
                const unpaidAmount = charge.charge - totalCredits;
                totalCredits = 0;

                const chargeDate = new Date(charge.date);
                const daysOld = Math.floor((today.getTime() - chargeDate.getTime()) / (1000 * 3600 * 24));

                if (daysOld <= 30) aging['0-30'] += unpaidAmount;
                else if (daysOld <= 60) aging['31-60'] += unpaidAmount;
                else if (daysOld <= 90) aging['61-90'] += unpaidAmount;
                else aging['90+'] += unpaidAmount;
            }
        }
        return aging;
    };

    const aging = calculateAging(patient.ledger);
    const totalBalance = Object.values(aging).reduce((sum, val) => sum + val, 0);

    const handleSaveEntry = (entry: Omit<LedgerEntry, 'id' | 'balance'>) => {
        if (!selectedPatientId) return;
        dispatch({ type: 'ADD_LEDGER_ENTRY', payload: { patientId: selectedPatientId, entry } });
        dispatch({ type: 'LOG_ACTION', payload: { type: 'add_ledger_entry', details: { patientId: selectedPatientId, ...entry } } });
        
        setModal(null);
    };

    const SortableHeader: React.FC<{
        label: string;
        columnKey: keyof LedgerEntry | 'balance';
        className?: string;
        align?: 'left' | 'right';
    }> = ({ label, columnKey, className = '', align = 'left' }) => (
        <th 
            className={`px-4 py-2 text-${align} text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 ${className}`}
            onClick={() => requestSort(columnKey)}
        >
            <div className={`flex items-center ${align === 'right' ? 'justify-end' : ''}`}>
                <span>{label}</span>
                <span className="ml-1 w-4 text-center">{getSortIcon(columnKey)}</span>
            </div>
        </th>
    );


    return (
        <div className="bg-white h-full shadow-lg rounded-md overflow-hidden flex flex-col">
            <div className="p-2 border-b">
                <div className="flex justify-between items-center">
                    <h2 className="text-lg font-bold text-gray-700">Ledger - {patient.firstName} {patient.lastName}</h2>
                    <div className="flex space-x-2">
                        <ActionButton icon="payment" text="Post Payment" onClick={() => setModal('payment')} />
                        <ActionButton icon="charge" text="New Charge" onClick={() => setModal('charge')} />
                        <ActionButton icon="writeoff" text="Write-off" onClick={() => setModal('writeoff')} />
                        <ActionButton icon="claim" text="Insurance Claim" onClick={() => setModal('claim')} />
                        <button className="flex items-center space-x-2 px-3 py-1 bg-gray-200 text-gray-600 rounded text-xs hover:bg-gray-300">
                        <span>🖨️</span><span>Print Statement</span>
                        </button>
                    </div>
                </div>
                <div className="mt-2 p-2 bg-gray-50 rounded-md flex items-center justify-between gap-4 text-sm">
                    <div className="flex items-center gap-4">
                        <span className="font-semibold">Filter by:</span>
                        <div>
                            <label htmlFor="startDate" className="text-xs mr-1 text-gray-600">Start Date:</label>
                            <input id="startDate" type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="p-1 border border-gray-300 rounded-md" />
                        </div>
                        <div>
                            <label htmlFor="endDate" className="text-xs mr-1 text-gray-600">End Date:</label>
                            <input id="endDate" type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="p-1 border border-gray-300 rounded-md" />
                        </div>
                        <div>
                            <label htmlFor="type" className="text-xs mr-1 text-gray-600">Type:</label>
                            <select id="type" name="type" value={filters.type} onChange={handleFilterChange} className="p-1 border border-gray-300 rounded-md">
                                <option value="all">All</option>
                                <option value="charges">Charges</option>
                                <option value="payments">Payments</option>
                                <option value="writeoffs">Write-offs</option>
                            </select>
                        </div>
                    </div>
                    <button onClick={clearFilters} className="px-3 py-1 bg-gray-200 text-gray-600 rounded text-xs hover:bg-gray-300">
                        Clear Filters
                    </button>
                </div>
            </div>
            <div className="flex-grow overflow-auto p-2">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <SortableHeader label="Date" columnKey="date" />
                            <SortableHeader label="Code" columnKey="code" />
                            <SortableHeader label="Description" columnKey="description" />
                            <SortableHeader label="Charge" columnKey="charge" align="right" />
                            <SortableHeader label="Payment" columnKey="payment" align="right" />
                            <SortableHeader label="Write-off" columnKey="writeOff" align="right" />
                            <SortableHeader label="Balance" columnKey="balance" align="right" />
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {sortedAndFilteredLedger.map((entry) => (
                            <tr key={entry.id}>
                                <td className="px-4 py-2 whitespace-nowrap">{new Date(entry.date).toLocaleDateString()}</td>
                                <td className="px-4 py-2 whitespace-nowrap">{entry.code}</td>
                                <td className="px-4 py-2 whitespace-nowrap">{entry.description}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-right">{entry.charge > 0 ? `$${entry.charge.toFixed(2)}` : ''}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-right text-green-600">
                                    {entry.payment > 0 ? (
                                        <div className="flex items-center justify-end space-x-2">
                                            <span>
                                                {entry.paymentType && paymentTypeIcons[entry.paymentType]}
                                            </span>
                                            <span>{`$${entry.payment.toFixed(2)}`}</span>
                                        </div>
                                    ) : ''}
                                </td>
                                <td className="px-4 py-2 whitespace-nowrap text-right text-red-600">{entry.writeOff > 0 ? `$${entry.writeOff.toFixed(2)}` : ''}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-right font-bold">{`$${entry.balance.toFixed(2)}`}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {sortedAndFilteredLedger.length === 0 && <div className="p-4 text-center text-gray-500">No transactions match the current filters.</div>}
            </div>
            <div className="p-2 border-t bg-gray-50 flex justify-end items-center space-x-6">
                <h3 className="text-sm font-semibold">Aging:</h3>
                <div>0-30 Days: <span className="font-bold">${aging['0-30'].toFixed(2)}</span></div>
                <div>31-60 Days: <span className="font-bold">${aging['31-60'].toFixed(2)}</span></div>
                <div>61-90 Days: <span className="font-bold">${aging['61-90'].toFixed(2)}</span></div>
                <div>90+ Days: <span className="font-bold">${aging['90+'].toFixed(2)}</span></div>
                <div className="font-bold text-lg">Total Balance: <span className="text-red-600">${totalBalance.toFixed(2)}</span></div>
            </div>
            {modal === 'payment' && <PaymentModal onSave={handleSaveEntry} onClose={() => setModal(null)} />}
            {modal === 'charge' && <ChargeModal onSave={handleSaveEntry} onClose={() => setModal(null)} />}
            {modal === 'writeoff' && <WriteOffModal onSave={handleSaveEntry} onClose={() => setModal(null)} />}
            {modal === 'claim' && patient && <InsuranceClaimModal patient={patient} onClose={() => setModal(null)} />}
        </div>
    );
};

// Modal Components
interface ModalProps {
    onSave: (entry: Omit<LedgerEntry, 'id' | 'balance'>) => void;
    onClose: () => void;
}

const PaymentModal: React.FC<ModalProps> = ({ onSave, onClose }) => {
    const [amount, setAmount] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [type, setType] = useState('Credit Card');

    const handleSave = () => {
        onSave({ 
            date, 
            code: '', 
            description: `Patient Payment - ${type}`, 
            charge: 0, 
            payment: Number(amount), 
            writeOff: 0, 
            paymentType: type as 'Credit Card' | 'Check' | 'Cash' 
        });
    };
    
    return (
        <ModalWrapper title="Post Payment" onClose={onClose} onSave={handleSave}>
            <div className="space-y-4">
                <Input label="Payment Amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} />
                <Input label="Payment Date" type="date" value={date} onChange={e => setDate(e.target.value)} />
                <Select label="Payment Type" value={type} onChange={e => setType(e.target.value)} options={['Credit Card', 'Check', 'Cash']} />
            </div>
        </ModalWrapper>
    );
};

const ChargeModal: React.FC<ModalProps> = ({ onSave, onClose }) => {
    const [treatment, setTreatment] = useState(TREATMENTS[0].name);
    const [fee, setFee] = useState(TREATMENTS[0].fee.toString());
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

    const handleTreatmentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedTreatment = TREATMENTS.find(t => t.name === e.target.value);
        if (selectedTreatment) {
            setTreatment(selectedTreatment.name);
            setFee(selectedTreatment.fee.toString());
        }
    };
    
    const handleSave = () => {
        const selectedTreatment = TREATMENTS.find(t => t.name === treatment);
        onSave({ date, code: selectedTreatment?.code || '', description: treatment, charge: Number(fee), payment: 0, writeOff: 0 });
    };

    return (
        <ModalWrapper title="New Charge" onClose={onClose} onSave={handleSave}>
            <div className="space-y-4">
                <Input label="Charge Date" type="date" value={date} onChange={e => setDate(e.target.value)} />
                <Select label="Procedure" value={treatment} onChange={handleTreatmentChange} options={TREATMENTS.map(t => t.name)} />
                <Input label="Fee" type="number" value={fee} onChange={e => setFee(e.target.value)} />
            </div>
        </ModalWrapper>
    );
};

const WriteOffModal: React.FC<ModalProps> = ({ onSave, onClose }) => {
    const [amount, setAmount] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [reason, setReason] = useState('Insurance Adjustment');
    
    const handleSave = () => {
        onSave({ date, code: '', description: `Write-off: ${reason}`, charge: 0, payment: 0, writeOff: Number(amount) });
    };

    return (
        <ModalWrapper title="Apply Write-off" onClose={onClose} onSave={handleSave}>
            <div className="space-y-4">
                <Input label="Write-off Amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} />
                <Input label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} />
                <Select label="Reason" value={reason} onChange={e => setReason(e.target.value)} options={['Insurance Adjustment', 'Professional Courtesy', 'Collection']} />
            </div>
        </ModalWrapper>
    );
};

const InsuranceClaimModal: React.FC<{ patient: Patient; onClose: () => void }> = ({ patient, onClose }) => {
    const { dispatch } = useSimulationContext();
    const proceduresToClaim = patient.ledger.filter(entry => entry.charge > 0);
    
    const [selectedProcedures, setSelectedProcedures] = useState<string[]>(proceduresToClaim.map(p => p.id));
    const [insuranceTarget, setInsuranceTarget] = useState<'primary' | 'secondary'>('primary');
    const [claimType, setClaimType] = useState<'Pre-Authorization' | 'Insurance Claim'>('Insurance Claim');
    const [attachments, setAttachments] = useState({ xray: false, perio: false, narrative: false });

    const handleProcedureToggle = (id: string) => {
        setSelectedProcedures(prev => 
            prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
        );
    };

    const handleSend = (sendMethod: 'Send Electronically' | 'Print') => {
        if (selectedProcedures.length === 0) {
            dispatch({ type: 'ADD_TOAST', payload: { message: 'Please select at least one procedure to include in the claim.', type: 'warning' }});
            return;
        }

        dispatch({
            type: 'LOG_ACTION',
            payload: {
                type: 'send_insurance_claim',
                details: {
                    patientId: patient.id,
                    procedures: selectedProcedures,
                    insurance: insuranceTarget,
                    type: claimType,
                    method: sendMethod,
                    attachments,
                }
            }
        });
        
        dispatch({ type: 'ADD_TOAST', payload: { message: `Claim for ${patient.firstName} ${patient.lastName} has been submitted (${sendMethod}).`, type: 'success' } });
        onClose();
    };

    const totalClaimAmount = proceduresToClaim
        .filter(p => selectedProcedures.includes(p.id))
        .reduce((sum, p) => sum + p.charge, 0);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-3xl max-h-[90vh] flex flex-col">
                <div className="border-b pb-2 mb-4">
                    <h2 className="text-xl font-bold text-gray-800">Create Insurance Claim</h2>
                    <p className="text-sm text-gray-600">For: {patient.firstName} {patient.lastName}</p>
                </div>
                
                <div className="flex-grow overflow-y-auto pr-2 space-y-6">
                    {/* Procedures section */}
                    <div>
                        <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">1. Select Procedures to Include</h3>
                        <div className="space-y-1 max-h-48 overflow-y-auto border rounded-md p-2 bg-gray-50">
                            {proceduresToClaim.length > 0 ? proceduresToClaim.map(proc => (
                                <label key={proc.id} className="flex items-center p-1 rounded hover:bg-gray-200 cursor-pointer">
                                    <input type="checkbox" checked={selectedProcedures.includes(proc.id)} onChange={() => handleProcedureToggle(proc.id)} className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                                    <span className="ml-3 text-sm flex-grow">{new Date(proc.date).toLocaleDateString()}: {proc.description}</span>
                                    <span className="text-sm font-medium">${proc.charge.toFixed(2)}</span>
                                </label>
                            )) : <p className="text-sm text-gray-500 p-2 text-center">No billable procedures found in the ledger.</p>}
                        </div>
                        <div className="text-right font-bold mt-2 pr-2">Total Claim: ${totalClaimAmount.toFixed(2)}</div>
                    </div>

                    {/* Options section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <RadioGroup
                            title="2. Select Insurance"
                            name="insuranceTarget"
                            value={insuranceTarget}
                            onChange={val => setInsuranceTarget(val as any)}
                            options={[
                                { label: 'Primary', value: 'primary', disabled: !patient.primaryInsurance },
                                { label: 'Secondary', value: 'secondary', disabled: !patient.secondaryInsurance },
                            ]}
                        />
                         <RadioGroup
                            title="3. Select Claim Type"
                            name="claimType"
                            value={claimType}
                            onChange={val => setClaimType(val as any)}
                            options={[
                                { label: 'Insurance Claim (Bill)', value: 'Insurance Claim' },
                                { label: 'Pre-Authorization (Estimate)', value: 'Pre-Authorization' },
                            ]}
                        />
                    </div>

                    {/* Attachments section */}
                    <div>
                        <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">4. Add Attachments</h3>
                        <div className="flex space-x-6 text-sm">
                           <Checkbox label="X-Rays" checked={attachments.xray} onChange={e => setAttachments(p => ({...p, xray: e.target.checked}))} />
                           <Checkbox label="Perio Charting" checked={attachments.perio} onChange={e => setAttachments(p => ({...p, perio: e.target.checked}))} />
                           <Checkbox label="Narrative" checked={attachments.narrative} onChange={e => setAttachments(p => ({...p, narrative: e.target.checked}))} />
                        </div>
                    </div>
                </div>

                {/* Footer with action buttons */}
                <div className="mt-6 pt-4 border-t flex justify-between items-center">
                    <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 text-sm font-medium">
                        Cancel
                    </button>
                    <div className="flex space-x-3">
                        <button onClick={() => handleSend('Print')} className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm font-medium">
                           <span>🖨️</span><span>Print</span>
                        </button>
                        <button onClick={() => handleSend('Send Electronically')} className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium">
                            <span>📤</span><span>Send Electronically</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// UI Helper Components
const ModalWrapper: React.FC<{ title: string, onClose: () => void, onSave: () => void, children: React.ReactNode }> = ({ title, onClose, onSave, children }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40">
        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-gray-800 mb-4">{title}</h2>
            {children}
            <div className="mt-6 flex justify-end space-x-3">
                <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 text-sm font-medium">Cancel</button>
                <button type="button" onClick={onSave} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium">Save</button>
            </div>
        </div>
    </div>
);

const Input: React.FC<{ label: string, value: string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, type?: string }> = ({ label, type = 'text', ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        <input type={type} {...props} className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md" />
    </div>
);

const Select: React.FC<{ label: string, value: string, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void, options: string[] }> = ({ label, options, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        <select {...props} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md">
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
    </div>
);

const ActionButton: React.FC<{ icon: 'payment' | 'charge' | 'writeoff' | 'claim', text: string, onClick: () => void }> = ({ icon, text, onClick }) => {
    const icons = {
        payment: '💵',
        charge: '➕',
        writeoff: '➖',
        claim: '📄'
    };
    return (
        <button onClick={onClick} className="flex items-center space-x-2 px-3 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600">
            <span>{icons[icon]}</span>
            <span>{text}</span>
        </button>
    );
};

const RadioGroup: React.FC<{title: string, name: string, value: string, onChange: (value: string) => void, options: {label: string, value: string, disabled?: boolean}[]}> = ({title, name, value, onChange, options}) => (
    <div>
        <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">{title}</h3>
        <div className="space-y-1">
            {options.map(opt => (
                <label key={opt.value} className={`flex items-center p-2 rounded text-sm ${opt.disabled ? 'cursor-not-allowed text-gray-400' : 'cursor-pointer hover:bg-gray-100'}`}>
                    <input type="radio" name={name} value={opt.value} checked={value === opt.value} onChange={e => onChange(e.target.value)} disabled={opt.disabled} className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500" />
                    <span className="ml-3">{opt.label}</span>
                </label>
            ))}
        </div>
    </div>
);

const Checkbox: React.FC<{label: string, checked: boolean, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void}> = ({label, ...props}) => (
    <label className="flex items-center cursor-pointer">
        <input type="checkbox" {...props} className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"/>
        <span className="ml-2">{label}</span>
    </label>
);


export default Ledger;