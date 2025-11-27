import React from 'react';
import { useSimulationContext } from '../../context/SimulationContext';
import { Module } from '../../types';

interface DashboardProps {
  setActiveModule: (module: Module) => void;
}

const formatDate = (dateString?: string) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    const adjustedDate = new Date(date.valueOf() + date.getTimezoneOffset() * 60 * 1000);
    return adjustedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); // Shorter format for dashboard
};


const Dashboard: React.FC<DashboardProps> = ({ setActiveModule }) => {
  const { state, dispatch } = useSimulationContext();
  const today = new Date('2025-11-13T12:00:00.000Z');
  const todayStr = today.toISOString().split('T')[0];

  const appointmentsToday = state.appointments.filter(
    (apt) => apt.startTime.toISOString().startsWith(todayStr)
  );
  
  const ledgerEntriesToday = state.patients.flatMap((p) =>
    p.ledger.filter((entry) => entry.date.startsWith(todayStr))
  );

  const productionToday = ledgerEntriesToday.reduce((sum, entry) => sum + entry.charge, 0);
  const collectionsToday = ledgerEntriesToday.reduce((sum, entry) => sum + entry.payment, 0);

  const pendingVerifications = state.verifications.filter(v => v.status === 'To Verify' || v.status === 'Needs Follow-up');

  // --- New Task Data ---
  const pendingMessages = [
    { patientId: 4, message: 'Wants to reschedule appointment.' },
    { patientId: 8, message: 'Question about recent bill.' }
  ];

  const followUpLabs = state.medicalRecords.filter(
    r => r.recordType === 'Lab Result' && r.status === 'Finalized'
  );

  const followUpImaging = state.medicalRecords.filter(
    r => r.recordType === 'Imaging Report' && r.status === 'Finalized'
  );

  const pendingFaxes = [
    { from: 'Dr. Allen (Perio)', subject: 'Referral for John Smith', date: '2025-11-12' },
    { from: 'Quest Diagnostics', subject: 'Lab Results for P. Abbott', date: '2025-11-13' }
  ];
  // --- End New Task Data ---

  const getPatientName = (id: number) => {
    const p = state.patients.find(p => p.id === id);
    return p ? `${p.lastName}, ${p.firstName}` : 'Unknown';
  }
  
  const handlePatientClick = (patientId: number) => {
      dispatch({ type: 'SELECT_PATIENT', payload: patientId });
      setActiveModule(Module.FamilyFile);
  }

  return (
    <div className="p-4 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Dashboard for {today.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h1>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Appointments Today" value={appointmentsToday.length.toString()} icon="📅" color="blue" />
        <KpiCard title="Total Production" value={`$${productionToday.toFixed(2)}`} icon="💰" color="green" />
        <KpiCard title="Total Collections" value={`$${collectionsToday.toFixed(2)}`} icon="💵" color="yellow" />
        <KpiCard title="Pending Verifications" value={pendingVerifications.length.toString()} icon="📋" color="purple" onClick={() => setActiveModule(Module.InsuranceVerifications)} />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Appointments */}
        <div className="lg:col-span-2">
          <DashboardWidget title="Today's Appointments">
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {appointmentsToday.sort((a,b) => a.startTime.getTime() - b.startTime.getTime()).map(apt => (
                <div key={apt.id} className="p-3 bg-gray-50 rounded-lg flex items-center justify-between hover:bg-gray-100">
                  <div className="flex items-center">
                    <div className="w-16 text-sm font-semibold text-gray-700">{apt.startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    <div className={`w-2 h-10 rounded-full ${apt.color} mr-4`}></div>
                    <div>
                      <a href="#" onClick={(e) => { e.preventDefault(); handlePatientClick(apt.patientId); }} className="font-bold text-blue-600 hover:underline">{getPatientName(apt.patientId)}</a>
                      <p className="text-xs text-gray-500">{apt.treatment}</p>
                    </div>
                  </div>
                  <div className="text-right text-xs text-gray-600">
                    <p>{apt.provider}</p>
                    <p>Op-{apt.operatory}</p>
                  </div>
                </div>
              ))}
              {appointmentsToday.length === 0 && <p className="text-center text-gray-500 py-4">No appointments scheduled for today.</p>}
            </div>
          </DashboardWidget>
        </div>

        {/* Task List */}
        <div>
          <DashboardWidget title="Task List">
            <div className="space-y-4">
               <div>
                   <h4 className="text-sm font-semibold text-gray-600 border-b pb-1 mb-2">Pending Verifications</h4>
                    {pendingVerifications.slice(0, 5).map(v => (
                        <div key={v.id} className="p-2 bg-purple-50 rounded flex justify-between items-center text-sm mb-1">
                            <div>
                              <a href="#" onClick={(e) => { e.preventDefault(); handlePatientClick(v.patientId); setActiveModule(Module.InsuranceVerifications); }} className="font-semibold text-purple-800 hover:underline">{getPatientName(v.patientId)}</a>
                               <p className="text-xs text-purple-600">Due: {new Date(v.dueDate).toLocaleDateString()}</p>
                            </div>
                            <span className="text-xs font-bold text-purple-700">{v.status}</span>
                        </div>
                    ))}
                     {pendingVerifications.length > 5 && <p className="text-xs text-center text-gray-500 mt-2">+ {pendingVerifications.length - 5} more...</p>}
                     {pendingVerifications.length === 0 && <p className="text-center text-gray-500 py-2 text-sm">No pending verifications.</p>}
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-gray-600 border-b pb-1 mb-2">Pending Messages</h4>
                    {pendingMessages.length > 0 ? pendingMessages.map((msg, index) => (
                        <div key={`msg-${index}`} className="p-2 bg-cyan-50 rounded flex justify-between items-center text-sm mb-1">
                            <div>
                                <a href="#" onClick={(e) => { e.preventDefault(); handlePatientClick(msg.patientId); }} className="font-semibold text-cyan-800 hover:underline">{getPatientName(msg.patientId)}</a>
                                <p className="text-xs text-cyan-600">{msg.message}</p>
                            </div>
                        </div>
                    )) : <p className="text-center text-gray-500 py-2 text-sm">No pending messages.</p>}
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-gray-600 border-b pb-1 mb-2">Follow-ups</h4>
                    {followUpLabs.map(r => (
                        <div key={r.id} className="p-2 bg-orange-50 rounded flex justify-between items-center text-sm mb-1">
                             <div>
                                <a href="#" onClick={(e) => { e.preventDefault(); handlePatientClick(r.patientId); setActiveModule(Module.MedicalRecords); }} className="font-semibold text-orange-800 hover:underline">{getPatientName(r.patientId)}</a>
                                <p className="text-xs text-orange-600">Lab Results to review</p>
                            </div>
                        </div>
                    ))}
                    {followUpImaging.map(r => (
                         <div key={r.id} className="p-2 bg-orange-50 rounded flex justify-between items-center text-sm mb-1">
                             <div>
                                <a href="#" onClick={(e) => { e.preventDefault(); handlePatientClick(r.patientId); setActiveModule(Module.MedicalRecords); }} className="font-semibold text-orange-800 hover:underline">{getPatientName(r.patientId)}</a>
                                <p className="text-xs text-orange-600">Imaging to review</p>
                            </div>
                        </div>
                    ))}
                    {(followUpLabs.length === 0 && followUpImaging.length === 0) && <p className="text-center text-gray-500 py-2 text-sm">No follow-ups needed.</p>}
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-gray-600 border-b pb-1 mb-2">Incoming Faxes</h4>
                    {pendingFaxes.length > 0 ? pendingFaxes.map((fax, index) => (
                        <div key={`fax-${index}`} className="p-2 bg-slate-50 rounded flex justify-between items-center text-sm mb-1">
                             <div>
                                <p className="font-semibold text-slate-800">{fax.from}</p>
                                <p className="text-xs text-slate-600">{fax.subject}</p>
                            </div>
                            <span className="text-xs font-bold text-slate-700">{formatDate(fax.date)}</span>
                        </div>
                    )) : <p className="text-center text-gray-500 py-2 text-sm">No new faxes.</p>}
                </div>
            </div>
          </DashboardWidget>
        </div>
      </div>
    </div>
  );
};

const KpiCard: React.FC<{ title: string; value: string; icon: string; color: string; onClick?: () => void }> = ({ title, value, icon, color, onClick }) => {
  const colors = {
    blue: 'bg-blue-100 text-blue-800',
    green: 'bg-green-100 text-green-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    purple: 'bg-purple-100 text-purple-800',
  };
  const cursorClass = onClick ? 'cursor-pointer hover:shadow-lg hover:-translate-y-1' : '';

  return (
    <div className={`p-4 rounded-xl shadow-sm transition-all duration-300 ${colors[color]} ${cursorClass}`} onClick={onClick}>
      <div className="flex justify-between items-start">
        <p className="text-sm font-medium opacity-80">{title}</p>
        <div className="text-3xl">{icon}</div>
      </div>
      <p className="text-3xl font-bold mt-2">{value}</p>
    </div>
  );
};

const DashboardWidget: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="bg-white p-4 rounded-xl shadow-sm h-full">
    <h3 className="text-lg font-bold text-gray-700 border-b pb-2 mb-4">{title}</h3>
    {children}
  </div>
);

export default Dashboard;