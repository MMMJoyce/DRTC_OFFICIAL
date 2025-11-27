import React from 'react';
import { useSimulationContext } from '../../context/SimulationContext';
import { PatientDocument } from '../../types';

const DocumentCenter: React.FC = () => {
    const { state, dispatch } = useSimulationContext();
    const { patients, selectedPatientId } = state;
    const patient = patients.find(p => p.id === selectedPatientId);

    const handleUpload = () => {
        if (!patient) return;

        // Create mock document data for the simulation
        const newDocument: Omit<PatientDocument, 'id'> = {
            name: `Scan_${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.pdf`,
            category: 'Consent Forms',
            uploadDate: new Date().toISOString().split('T')[0],
            previewUrl: `https://picsum.photos/seed/${Date.now()}/200/280`,
        };

        dispatch({
            type: 'ADD_DOCUMENT',
            payload: { patientId: patient.id, document: newDocument },
        });

        dispatch({ type: 'LOG_ACTION', payload: { type: 'upload_document', details: { patientId: patient.id } } });
        dispatch({ type: 'ADD_TOAST', payload: { message: 'Simulated: A file has been uploaded and categorized.', type: 'success' } });
    };

    if (!patient) {
        return <div className="p-4 text-gray-600">Please select a patient from the Family File to view their documents.</div>;
    }

    return (
        <div className="bg-white h-full shadow-lg rounded-md overflow-hidden flex flex-col">
            <div className="p-2 border-b flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-700">Document Center - {patient.firstName} {patient.lastName}</h2>
                <button onClick={handleUpload} className="px-3 py-1 bg-blue-500 text-white rounded text-xs">Upload Document</button>
            </div>
            <div className="flex-grow overflow-auto p-4">
                <div 
                    onDrop={(e) => { e.preventDefault(); handleUpload(); }}
                    onDragOver={(e) => e.preventDefault()}
                    className="border-2 border-dashed border-gray-300 rounded-lg p-10 text-center text-gray-500 mb-6 hover:border-blue-500 hover:text-blue-500"
                >
                    Drag and drop files here to upload (simulation)
                </div>
                
                <h3 className="text-md font-semibold text-gray-800 mb-4">Stored Documents</h3>
                {patient.documents.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {patient.documents.map(doc => (
                            <div key={doc.id} className="border rounded-lg shadow-sm overflow-hidden group">
                                <img src={doc.previewUrl} alt={doc.name} className="h-32 w-full object-cover" />
                                <div className="p-2">
                                    <p className="text-sm font-semibold truncate group-hover:text-blue-600">{doc.name}</p>
                                    <p className="text-xs text-gray-500">{doc.category}</p>
                                    <p className="text-xs text-gray-400">Uploaded: {doc.uploadDate}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center text-gray-500 py-10">No documents found for this patient.</div>
                )}
            </div>
        </div>
    );
};

export default DocumentCenter;