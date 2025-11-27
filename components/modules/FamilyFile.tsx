import React, { useState, useEffect } from 'react';
import { useSimulationContext } from '../../context/SimulationContext';
import { Patient, Insurance } from '../../types';
import { GoogleGenAI } from '@google/genai';

const FamilyFile: React.FC = () => {
  const { state, dispatch } = useSimulationContext();
  const { patients, selectedPatientId } = state;
  const selectedPatient = patients.find(p => p.id === selectedPatientId) || null;

  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [formData, setFormData] = useState<Partial<Patient>>(selectedPatient || {});
  const [familyLinkToId, setFamilyLinkToId] = useState<number | null>(null);
  const [isGeneratingPhoto, setIsGeneratingPhoto] = useState(false);

  useEffect(() => {
    if (selectedPatient) {
      // If a patient is selected, display their data and exit creation mode.
      setFormData(selectedPatient);
      setIsCreatingNew(false);
    }
    // If no patient is selected, the component will either show the search prompt
    // or the new patient form, based on the `isCreatingNew` flag, which is
    // controlled by user actions like clicking the 'New Patient' button.
  }, [selectedPatient]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;

    if (name === 'medicalAlerts') {
        const alerts = value.split(',').map(alert => alert.trim()).filter(Boolean);
        setFormData({ ...formData, [name]: alerts });
        return;
    }
    
    const processedValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

    // Handle nested insurance objects
    if (name.includes('.')) {
        const [objectKey, fieldKey] = name.split('.') as ['primaryInsurance' | 'secondaryInsurance', keyof Insurance];
        setFormData(prev => ({
            ...prev,
            [objectKey]: {
                ...(prev[objectKey] || {}),
                [fieldKey]: processedValue,
            }
        }));
    } else {
        setFormData({ ...formData, [name]: processedValue });
    }
  };
  
  const handleSave = () => {
    if (isCreatingNew) {
        if (!formData.firstName || !formData.lastName || !formData.dob) {
            dispatch({ type: 'ADD_TOAST', payload: { message: 'First Name, Last Name, and DOB are required.', type: 'error' } });
            return;
        }
        
        // Ensure all required Patient fields are present before dispatching
        const newPatientPayload: Patient = {
            id: -1, // Will be replaced by reducer
            firstName: formData.firstName || '',
            lastName: formData.lastName || '',
            dob: formData.dob || '',
            gender: formData.gender || 'Other',
            address: formData.address || '',
            phone: formData.phone || '',
            email: formData.email || '',
            familyMemberIds: formData.familyMemberIds || [],
            medicalHistory: formData.medicalHistory || [],
            medicalAlerts: formData.medicalAlerts || [],
            dentalHistory: formData.dentalHistory || [],
            primaryInsurance: formData.primaryInsurance,
            secondaryInsurance: formData.secondaryInsurance,
            ledger: formData.ledger || [],
            chart: formData.chart || [],
            documents: formData.documents || [],
            photoUrl: formData.photoUrl,
            referralSource: formData.referralSource,
            employer: formData.employer,
            firstVisitDate: formData.firstVisitDate || new Date().toISOString().split('T')[0],
            lastVisitDate: formData.lastVisitDate,
        };

        if (familyLinkToId) {
            dispatch({ 
                type: 'ADD_FAMILY_MEMBER', 
                payload: { patientData: newPatientPayload, familyLinkToId } 
            });
            dispatch({ type: 'ADD_TOAST', payload: { message: 'Family member created successfully!', type: 'success' } });
        } else {
            dispatch({ type: 'ADD_PATIENT', payload: newPatientPayload });
            dispatch({ type: 'ADD_TOAST', payload: { message: 'Patient created successfully!', type: 'success' } });
        }
        dispatch({ type: 'LOG_ACTION', payload: { type: 'create_patient', details: { name: `${formData.firstName} ${formData.lastName}` } } });
        setIsCreatingNew(false);
        setFamilyLinkToId(null);
    } else {
        if (!formData.id) return; // Should not happen if not creating new
        dispatch({ type: 'UPDATE_PATIENT', payload: formData as Patient });
        dispatch({ type: 'LOG_ACTION', payload: { type: 'update_patient', details: { id: formData.id } } });
        dispatch({ type: 'ADD_TOAST', payload: { message: 'Patient information saved!', type: 'success' } });
    }
  };

  const handleDelete = () => {
    if (selectedPatient && window.confirm(`Are you sure you want to delete ${selectedPatient.firstName} ${selectedPatient.lastName}? This action cannot be undone.`)) {
        dispatch({ type: 'DELETE_PATIENT', payload: selectedPatient.id });
        dispatch({ type: 'LOG_ACTION', payload: { type: 'delete_patient', details: { id: selectedPatient.id } } });
        dispatch({ type: 'ADD_TOAST', payload: { message: 'Patient deleted.', type: 'info' } });
    }
  };

  const startNewPatient = () => {
      dispatch({ type: 'SELECT_PATIENT', payload: null });
      setIsCreatingNew(true);
      setFamilyLinkToId(null);
      setFormData({ gender: 'Other' });
  };
  
  const startNewFamilyMember = () => {
    if (!selectedPatient) return;

    setFamilyLinkToId(selectedPatient.id);
    setIsCreatingNew(true);
    dispatch({ type: 'SELECT_PATIENT', payload: null });
    
    setFormData({
        lastName: selectedPatient.lastName,
        address: selectedPatient.address,
        phone: selectedPatient.phone,
        gender: 'Other',
        primaryInsurance: selectedPatient.primaryInsurance,
        secondaryInsurance: selectedPatient.secondaryInsurance,
    });
  };

  const calculateAge = (dob: string) => {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
  };

  const handleUploadPhoto = () => {
      const randomSeed = Math.random().toString(36).substring(7);
      const photoUrl = `https://picsum.photos/seed/${randomSeed}/200`;
      setFormData(prev => ({ ...prev, photoUrl }));
      dispatch({ type: 'LOG_ACTION', payload: { type: 'upload_photo', details: {} } });
  };

  const handleGeneratePhoto = async () => {
      if (!formData.dob || !formData.gender) {
          dispatch({ type: 'ADD_TOAST', payload: { message: 'Please ensure Date of Birth and Gender are filled out to generate a photo.', type: 'warning' }});
          return;
      }
      setIsGeneratingPhoto(true);
      try {
          // FIX: Updated Gemini API call to use new GoogleGenAI({apiKey:...}), ai.models.generateImages, a supported model, and correct response parsing per guidelines.
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const age = calculateAge(formData.dob);
          const gender = formData.gender;
          const prompt = `A professional, realistic headshot photo of a ${age}-year-old ${gender}. Studio lighting, looking at the camera.`;

          const response = await ai.models.generateImages({
              model: 'imagen-4.0-generate-001',
              prompt: prompt,
              config: {
                  numberOfImages: 1,
                  outputMimeType: 'image/jpeg',
                  aspectRatio: '1:1',
              },
          });

          const base64ImageBytes = response.generatedImages[0].image.imageBytes;
          const imageUrl = `data:image/jpeg;base64,${base64ImageBytes}`;
          setFormData(prev => ({ ...prev, photoUrl: imageUrl }));
          dispatch({ type: 'LOG_ACTION', payload: { type: 'generate_photo_ai', details: { prompt } } });
          dispatch({ type: 'ADD_TOAST', payload: { message: 'AI photo generated successfully!', type: 'success' } });

      } catch (error) {
          console.error("Error generating image with AI:", error);
          dispatch({ type: 'ADD_TOAST', payload: { message: 'Failed to generate photo. Please try again.', type: 'error' } });
      } finally {
          setIsGeneratingPhoto(false);
      }
  };


  const renderPatientForm = () => (
     <div className="p-4 space-y-4">
        {/* Patient Demographics */}
        <fieldset className="border p-4 rounded-md">
            <legend className="text-sm font-medium text-gray-700 px-2">Patient Information</legend>
            <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-shrink-0 flex flex-col items-center space-y-3 md:w-40">
                    {isGeneratingPhoto ? (
                        <div className="w-32 h-32 bg-gray-200 rounded-full flex items-center justify-center animate-pulse">
                            <span className="text-xs text-gray-500">Generating...</span>
                        </div>
                    ) : formData.photoUrl ? (
                        <img src={formData.photoUrl} alt={`${formData.firstName || 'Patient'}'s photo`} className="w-32 h-32 rounded-full object-cover shadow-md" />
                    ) : (
                        <div className="w-32 h-32 bg-gray-200 rounded-full flex items-center justify-center text-gray-400">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                        </div>
                    )}
                    <div className="flex flex-col space-y-2 w-full">
                        <button
                            type="button"
                            onClick={handleUploadPhoto}
                            disabled={isGeneratingPhoto}
                            className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-xs hover:bg-gray-300 disabled:bg-gray-200 disabled:cursor-not-allowed"
                        >
                            Upload Photo
                        </button>
                        <button
                            type="button"
                            onClick={handleGeneratePhoto}
                            disabled={isGeneratingPhoto}
                            className="px-3 py-1 bg-indigo-500 text-white rounded text-xs hover:bg-indigo-600 disabled:bg-indigo-300 disabled:cursor-not-allowed"
                        >
                            {isGeneratingPhoto ? 'Generating...' : 'Generate with AI'}
                        </button>
                    </div>
                </div>
                <div className="flex-grow">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <InputField label="First Name" name="firstName" value={formData.firstName || ''} onChange={handleInputChange} />
                        <InputField label="Last Name" name="lastName" value={formData.lastName || ''} onChange={handleInputChange} />
                        <InputField label="Date of Birth" name="dob" type="date" value={formData.dob || ''} onChange={handleInputChange} />
                        <div>
                        <label className="block text-sm font-medium text-gray-700">Gender</label>
                        <select name="gender" value={formData.gender || 'Other'} onChange={handleInputChange} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md">
                            <option>Male</option>
                            <option>Female</option>
                            <option>Other</option>
                        </select>
                        </div>
                        <InputField label="Phone" name="phone" value={formData.phone || ''} onChange={handleInputChange} />
                        <InputField label="Email" name="email" type="email" value={formData.email || ''} onChange={handleInputChange} />
                        <InputField label="Address" name="address" value={formData.address || ''} onChange={handleInputChange} className="md:col-span-3"/>
                        <InputField label="Employer" name="employer" value={formData.employer || ''} onChange={handleInputChange} />
                        <InputField label="Referral Source" name="referralSource" value={formData.referralSource || ''} onChange={handleInputChange} />
                        <InputField 
                            label="Medical Alerts"
                            name="medicalAlerts"
                            value={Array.isArray(formData.medicalAlerts) ? formData.medicalAlerts.join(', ') : ''}
                            onChange={handleInputChange}
                            placeholder="Separate alerts with a comma"
                            className="md:col-span-3"
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 border-t pt-4">
                        <InputField label="First Visit" name="firstVisitDate" type="date" value={formData.firstVisitDate || ''} onChange={handleInputChange} />
                        <InputField label="Last Visit" name="lastVisitDate" type="date" value={formData.lastVisitDate || ''} onChange={handleInputChange} />
                    </div>
                </div>
            </div>
        </fieldset>

        {/* Insurance sections */}
        <InsuranceFormSection title="Primary Insurance" data={formData.primaryInsurance || {}} onChange={handleInputChange} namePrefix="primaryInsurance" />
        <InsuranceFormSection title="Secondary Insurance" data={formData.secondaryInsurance || {}} onChange={handleInputChange} namePrefix="secondaryInsurance" />

        <div className="flex justify-between items-center pt-4">
            <div>
                {!isCreatingNew && selectedPatient && (
                    <button
                        type="button"
                        onClick={handleDelete}
                        className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                    >
                        Delete Patient
                    </button>
                )}
            </div>
            <div className="flex justify-end space-x-3">
                <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                    {isCreatingNew ? 'Create Patient' : 'Save Changes'}
                </button>
            </div>
        </div>
     </div>
  );

  return (
    <div className="bg-white h-full shadow-lg rounded-md overflow-hidden flex flex-col">
      <div className="p-2 border-b flex justify-between items-center">
        <h2 className="text-lg font-bold text-gray-700">Family File</h2>
        <div className="flex space-x-2">
            <button 
                onClick={startNewFamilyMember}
                disabled={!selectedPatient}
                className="px-3 py-1 bg-cyan-500 text-white rounded text-xs hover:bg-cyan-600 disabled:bg-gray-400"
            >
                Add Family Member
            </button>
            <button onClick={startNewPatient} className="px-3 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600">New Patient</button>
        </div>
      </div>
      <div className="flex-grow overflow-auto">
        { selectedPatient || isCreatingNew ? renderPatientForm() : <PatientSearch onSelect={() => setIsCreatingNew(false)} /> }
      </div>
    </div>
  );
};

interface InputFieldProps {
    label: string;
    name: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    type?: string;
    className?: string;
    placeholder?: string;
}

const InputField: React.FC<InputFieldProps> = ({ label, name, value, onChange, type = 'text', className = '', placeholder }) => (
    <div className={className}>
        <label htmlFor={name} className="block text-sm font-medium text-gray-700">{label}</label>
        <input type={type} name={name} id={name} value={value} onChange={onChange} placeholder={placeholder} className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md" />
    </div>
);

const InsuranceFormSection: React.FC<{
    title: string;
    data: Partial<Insurance>;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
    namePrefix: string;
}> = ({ title, data, onChange, namePrefix }) => (
    <fieldset className="border p-4 rounded-md">
        <legend className="text-sm font-medium text-gray-700 px-2">{title}</legend>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
            <div>
                <label className="block text-xs font-medium text-gray-600">Company</label>
                <input type="text" name={`${namePrefix}.company`} value={data.company || ''} onChange={onChange} className="mt-1 input-field" />
            </div>
            <div>
                <label className="block text-xs font-medium text-gray-600">Plan</label>
                <input type="text" name={`${namePrefix}.plan`} value={data.plan || ''} onChange={onChange} className="mt-1 input-field" />
            </div>
            <div>
                <label className="block text-xs font-medium text-gray-600">Group #</label>
                <input type="text" name={`${namePrefix}.groupNumber`} value={data.groupNumber || ''} onChange={onChange} className="mt-1 input-field" />
            </div>
            <div>
                <label className="block text-xs font-medium text-gray-600">Policy #</label>
                <input type="text" name={`${namePrefix}.policyNumber`} value={data.policyNumber || ''} onChange={onChange} className="mt-1 input-field" />
            </div>
            <div>
                <label className="block text-xs font-medium text-gray-600">Subscriber ID</label>
                <input type="text" name={`${namePrefix}.subscriberId`} value={data.subscriberId || ''} onChange={onChange} className="mt-1 input-field" />
            </div>
            <div>
                <label className="block text-xs font-medium text-gray-600">Relationship</label>
                <select name={`${namePrefix}.relationship`} value={data.relationship || ''} onChange={onChange} className="mt-1 input-field">
                    <option value="">Select...</option>
                    <option>Self</option>
                    <option>Spouse</option>
                    <option>Child</option>
                </select>
            </div>
            <div>
                <label className="block text-xs font-medium text-gray-600">Effective Date</label>
                <input type="date" name={`${namePrefix}.policyEffectiveDate`} value={data.policyEffectiveDate || ''} onChange={onChange} className="mt-1 input-field"/>
            </div>
             <div className="flex items-center pt-4">
                <input type="checkbox" name={`${namePrefix}.isActive`} checked={data.isActive || false} onChange={onChange} className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                <label className="ml-2 block text-xs font-medium text-gray-600">Is Active</label>
            </div>
            <div className="md:col-span-2">
                <label className="block text-xs font-medium text-gray-600">Coverage (Annual / Used)</label>
                <div className="flex items-center space-x-2">
                    <input type="number" placeholder="Total" name={`${namePrefix}.coverage`} value={data.coverage ?? ''} onChange={onChange} className="mt-1 input-field" />
                    <span className="text-gray-500">/</span>
                    <input type="number" placeholder="Used" name={`${namePrefix}.used`} value={data.used ?? ''} onChange={onChange} className="mt-1 input-field" />
                </div>
                {data.coverage != null && data.coverage > 0 && (
                    <div className="mt-2">
                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                            <span>Remaining: ${(data.coverage - (data.used || 0)).toFixed(2)}</span>
                            <span>{(((data.used || 0) / data.coverage) * 100).toFixed(0)}% Used</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${Math.min(((data.used || 0) / data.coverage) * 100, 100)}%` }}></div>
                        </div>
                    </div>
                )}
            </div>
            <div className="md:col-span-2">
                <label className="block text-xs font-medium text-gray-600">Deductible (Total / Met)</label>
                 <div className="flex items-center space-x-2">
                    <input type="number" placeholder="Total" name={`${namePrefix}.deductible`} value={data.deductible ?? ''} onChange={onChange} className="mt-1 input-field" />
                    <span className="text-gray-500">/</span>
                    <input type="number" placeholder="Met" name={`${namePrefix}.met`} value={data.met ?? ''} onChange={onChange} className="mt-1 input-field" />
                </div>
                {data.deductible != null && data.deductible > 0 && (
                     <div className="mt-2">
                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                            <span>Remaining: ${(data.deductible - (data.met || 0)).toFixed(2)}</span>
                            <span>{(((data.met || 0) / data.deductible) * 100).toFixed(0)}% Met</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div className="bg-green-600 h-2.5 rounded-full" style={{ width: `${Math.min(((data.met || 0) / data.deductible) * 100, 100)}%` }}></div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    </fieldset>
);


const PatientSearch: React.FC<{ onSelect: (id: number) => void }> = ({ onSelect }) => {
    const { state, dispatch } = useSimulationContext();
    const [searchTerm, setSearchTerm] = useState('');

    const filteredPatients = state.patients.filter(p => 
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.dob.includes(searchTerm)
    );

    const handleSelect = (id: number) => {
        dispatch({ type: 'SELECT_PATIENT', payload: id });
        onSelect(id);
    };

    return (
        <div className="p-4">
            <h3 className="font-semibold text-gray-800 mb-2">Search for a Patient</h3>
            <input 
                type="text"
                placeholder="Search by name or DOB..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
            />
            <ul className="mt-4 max-h-96 overflow-y-auto border rounded-md">
                {filteredPatients.map(p => (
                    <li 
                        key={p.id} 
                        className="p-2 border-b hover:bg-blue-50 cursor-pointer flex justify-between"
                        onClick={() => handleSelect(p.id)}
                    >
                        <span>{p.lastName}, {p.firstName}</span>
                        <span className="text-gray-500">{p.dob}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default FamilyFile;
