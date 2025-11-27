import React, { useState, useMemo } from 'react';
import { useSimulationContext } from '../../context/SimulationContext';
import { Appointment, LedgerEntry } from '../../types';
import { TREATMENTS, PROVIDERS, PROCEDURE_CODES } from '../../constants';

// --- Data Hook ---
// This hook is parameterized by date to make the component dynamic.
const useReportData = (date: Date) => {
  const { state } = useSimulationContext();
  const dateStr = date.toISOString().split('T')[0];

  const appointmentsForDate = state.appointments.filter(
    (apt) => apt.startTime.toISOString().startsWith(dateStr)
  );

  const paymentsForDate = state.patients.flatMap(p =>
    p.ledger.filter(entry => entry.date.startsWith(dateStr) && entry.payment > 0)
      .map(entry => ({ ...entry, patientName: `${p.lastName}, ${p.firstName}` }))
  );

  const totalPayments = paymentsForDate.reduce((sum, entry) => sum + entry.payment, 0);

  // FIX: Explicitly type the accumulator for the `reduce` function by providing a generic type argument.
  // This ensures TypeScript correctly infers the type of `acc` within the callback, resolving errors
  // where properties like `.total` were accessed on a value inferred as `unknown`.
  const productionByProvider = appointmentsForDate.reduce<Record<string, { total: number; procedures: (Appointment & { fee: number })[] }>>((acc, apt) => {
    let fee = apt.fee || 0;
    if (fee === 0) {
      const proc = PROCEDURE_CODES.find(p => p.adaCode === apt.procedureCode);
      if (proc) fee = proc.fee;
      else {
        const treatment = TREATMENTS.find(t => t.name === apt.treatment);
        if (treatment) fee = treatment.fee;
        else fee = 50 + (apt.treatment.length * 5); // Heuristic for treatments without a set fee
      }
    }
    if (!acc[apt.provider]) {
      acc[apt.provider] = { total: 0, procedures: [] };
    }
    acc[apt.provider].total += fee;
    acc[apt.provider].procedures.push({ ...apt, fee });
    return acc;
  }, {});

  const totalProduction = Object.values(productionByProvider).reduce((sum, providerData) => sum + providerData.total, 0);

  return { state, appointmentsForDate, totalProduction, paymentsForDate, totalPayments, productionByProvider };
};

// --- Report Content Components ---

const DaySheetContent: React.FC<{ date: Date }> = ({ date }) => {
  const { state, appointmentsForDate, totalProduction, totalPayments } = useReportData(date);
  const { dispatch } = useSimulationContext();

  const getPatientName = (id: number) => {
    const p = state.patients.find(p => p.id === id);
    return p ? `${p.lastName}, ${p.firstName}` : 'Unknown';
  };
  
  const handlePatientSelect = (patientId: number) => {
      dispatch({ type: 'SELECT_PATIENT', payload: patientId });
      dispatch({ type: 'ADD_TOAST', payload: { message: `Patient ${getPatientName(patientId)} selected.`, type: 'info' } });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-bold text-gray-800">Summary</h3>
        <div className="grid grid-cols-3 gap-4 mt-2 text-center">
          <div className="bg-blue-100 p-3 rounded-lg"><div className="text-2xl font-bold">{appointmentsForDate.length}</div><div className="text-xs">Appointments</div></div>
          <div className="bg-green-100 p-3 rounded-lg"><div className="text-2xl font-bold">${totalProduction.toFixed(2)}</div><div className="text-xs">Total Production</div></div>
          <div className="bg-yellow-100 p-3 rounded-lg"><div className="text-2xl font-bold">${totalPayments.toFixed(2)}</div><div className="text-xs">Total Collections</div></div>
        </div>
      </div>
      <div>
        <h3 className="font-bold text-gray-800">Appointments Schedule</h3>
        <table className="w-full mt-2 text-xs">
          <thead className="bg-gray-200"><tr><th className="th-header">Time</th><th className="th-header">Patient</th><th className="th-header">Provider</th><th className="th-header">Treatment</th></tr></thead>
          <tbody>
            {appointmentsForDate.sort((a, b) => a.startTime.getTime() - b.startTime.getTime()).map(apt => (
              <tr key={apt.id} className="border-b"><td className="td-cell">{apt.startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td><td className="td-cell"><button onClick={() => handlePatientSelect(apt.patientId)} className="text-blue-600 hover:underline">{getPatientName(apt.patientId)}</button></td><td className="td-cell">{apt.provider}</td><td className="td-cell">{apt.treatment}</td></tr>
            ))}
            {appointmentsForDate.length === 0 && <tr><td colSpan={4} className="text-center p-4 text-gray-500">No appointments scheduled for this date.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const DepositSlipContent: React.FC<{ date: Date }> = ({ date }) => {
  const { paymentsForDate, totalPayments } = useReportData(date);
  const [expandedType, setExpandedType] = useState<string | null>(null);

  // FIX: Explicitly type the accumulator for the `reduce` function by providing a generic type argument.
  // This ensures TypeScript correctly infers the type of `acc` within the callback, resolving errors
  // where properties like `.total` and `.payments` were accessed on a value inferred as `unknown`.
  const paymentsByType = paymentsForDate.reduce<Record<string, { total: number; payments: (LedgerEntry & { patientName: string; })[] }>>((acc, p) => {
    const type = p.paymentType || 'Other';
    if (!acc[type]) acc[type] = { total: 0, payments: [] };
    acc[type].total += p.payment;
    acc[type].payments.push(p);
    return acc;
  }, {});

  return (
    <div>
      <h3 className="font-bold text-gray-800 mb-2">Collections by Type</h3>
      <div className="space-y-2 text-sm">
        {Object.entries(paymentsByType).map(([type, data]) => (
          <div key={type}>
            <div onClick={() => setExpandedType(expandedType === type ? null : type)} className="flex justify-between p-3 bg-gray-100 rounded-md cursor-pointer hover:bg-gray-200">
              <span className="font-semibold">{type}</span>
              <div className="flex items-center">
                <strong className="mr-4">${data.total.toFixed(2)}</strong>
                <span className={`transform transition-transform ${expandedType === type ? 'rotate-180' : ''}`}>▼</span>
              </div>
            </div>
            {expandedType === type && (
              <div className="border border-t-0 rounded-b-md p-2 bg-white text-xs">
                {data.payments.map(p => <div key={p.id} className="flex justify-between py-1 px-2 border-b"><span>{p.patientName}</span><span>${p.payment.toFixed(2)}</span></div>)}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="flex justify-between p-3 mt-4 bg-yellow-100 rounded-lg text-lg">
        <span className="font-bold">Total Deposit</span><strong className="font-bold">${totalPayments.toFixed(2)}</strong>
      </div>
    </div>
  );
};

const ProductionSummaryContent: React.FC<{ date: Date }> = ({ date }) => {
  const { productionByProvider } = useReportData(date);
  const [expandedProvider, setExpandedProvider] = useState<string | null>(null);
  
  const totalProduction = Object.values(productionByProvider).reduce((s, p) => s + p.total, 0);

  return (
    <div>
      <h3 className="font-bold text-gray-800 mb-2">Production by Provider</h3>
      <table className="w-full text-sm">
        <thead className="bg-gray-200"><tr><th className="th-header">Provider</th><th className="th-header text-right">Production</th></tr></thead>
        <tbody>
          {PROVIDERS.map(provider => {
            const data = productionByProvider[provider];
            if (!data || data.total === 0) return null;
            return (
              <React.Fragment key={provider}>
                <tr onClick={() => setExpandedProvider(expandedProvider === provider ? null : provider)} className="border-b cursor-pointer hover:bg-blue-50">
                  <td className="td-cell font-semibold">{provider}</td>
                  <td className="td-cell text-right font-semibold">${(data?.total || 0).toFixed(2)}</td>
                </tr>
                {expandedProvider === provider && (
                  <tr className="bg-gray-50">
                    <td colSpan={2} className="p-2">
                      <table className="w-full text-xs bg-white">
                        <thead><tr><th className="p-1 text-left font-normal text-gray-500">Time</th><th className="p-1 text-left font-normal text-gray-500">Treatment</th><th className="p-1 text-right font-normal text-gray-500">Fee</th></tr></thead>
                        <tbody>{data.procedures.map(proc => <tr key={proc.id} className="border-b"><td className="p-1">{proc.startTime.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</td><td className="p-1">{proc.treatment}</td><td className="p-1 text-right">${proc.fee.toFixed(2)}</td></tr>)}</tbody>
                      </table>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            )
          })}
        </tbody>
        <tfoot className="font-bold bg-gray-100">
          <tr><td className="td-cell text-right">Total:</td><td className="td-cell text-right">${totalProduction.toFixed(2)}</td></tr>
        </tfoot>
      </table>
    </div>
  );
}

// --- Main OfficeManager Component ---
const OfficeManager: React.FC = () => {
  const { dispatch } = useSimulationContext();
  const [selectedDate, setSelectedDate] = useState(new Date('2025-11-13T12:00:00Z'));
  const [activeReport, setActiveReport] = useState('Day Sheet');

  const handleReportSelect = (reportName: string) => {
    dispatch({ type: 'LOG_ACTION', payload: { type: 'run_report', details: { reportName } } });
    setActiveReport(reportName);
  };
  
  const reports = ['Day Sheet', 'Deposit Slip', 'Production Summary', 'End-of-Day'];

  const renderReportContent = () => {
    switch(activeReport) {
      case 'Day Sheet': return <DaySheetContent date={selectedDate} />;
      case 'Deposit Slip': return <DepositSlipContent date={selectedDate} />;
      case 'Production Summary': return <ProductionSummaryContent date={selectedDate} />;
      case 'End-of-Day': return <div className="space-y-8"><DaySheetContent date={selectedDate} /><hr /><ProductionSummaryContent date={selectedDate} /><hr /><DepositSlipContent date={selectedDate} /></div>;
      default: return null;
    }
  }

  return (
    <div className="bg-white h-full shadow-lg rounded-md overflow-hidden flex">
      <nav className="w-60 bg-gray-50 border-r p-4 flex flex-col space-y-4">
        <div>
          <label htmlFor="report-date" className="block text-sm font-bold text-gray-700 mb-2">Report Date</label>
          <input 
            type="date" 
            id="report-date"
            value={selectedDate.toISOString().split('T')[0]}
            onChange={e => setSelectedDate(new Date(e.target.value))}
            className="input-field"
          />
        </div>
        <div className="border-t pt-4">
          <h3 className="text-sm font-bold text-gray-700 mb-2">Reports</h3>
          <div className="space-y-1">
            {reports.map(report => (
              <button 
                key={report}
                onClick={() => handleReportSelect(report)}
                className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${activeReport === report ? 'bg-blue-500 text-white font-semibold' : 'hover:bg-gray-200'}`}
              >
                {report}
              </button>
            ))}
          </div>
        </div>
      </nav>
      <main className="flex-grow flex flex-col">
        <header className="p-4 border-b bg-white">
          <h2 className="text-xl font-bold text-gray-800">{activeReport} Report</h2>
          <p className="text-sm text-gray-500">
            Showing data for {selectedDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </header>
        <div className="flex-grow overflow-y-auto p-6 bg-gray-100">
          {renderReportContent()}
        </div>
      </main>
    </div>
  );
};

export default OfficeManager;
