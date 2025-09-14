import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged,
    createUserWithEmailAndPassword
} from 'firebase/auth';
import { 
    getFirestore, 
    collection, 
    addDoc, 
    query, 
    onSnapshot, 
    doc, 
    updateDoc, 
    deleteDoc,
    Timestamp,
    orderBy
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- Helper Functions & Constants ---
const Collections = {
    WORKERS: 'workers',
    RECORDS: 'records'
};

const formatDate = (date) => {
    if (!date) return '';
    const d = date instanceof Timestamp ? date.toDate() : new Date(date);
    return d.toLocaleDateString('en-CA'); // YYYY-MM-DD format
};

// --- SVG Icons ---
const PlusIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
);
const UserPlusIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/></svg>
);
const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
);
const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" x2="10" y1="11" y2="17"></line><line x1="14" x2="14" y1="11" y2="17"></line></svg>
);
const ArrowLeftIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
);
const LogOutIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
);

const BoutiqueIcon = ({size = 192}) => (
    <svg width={size} height={size} viewBox="0 0 192 192" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="192" height="192" rx="48" fill="#FCE7F3"/>
        <path d="M96 24L60 60V132L96 168L132 132V60L96 24Z" fill="#DB2777"/>
        <path d="M96 84C109.807 84 121 72.8071 121 59C121 45.1929 109.807 34 96 34C82.1929 34 71 45.1929 71 59C71 72.8071 82.1929 84 96 84Z" fill="#F9A8D4"/>
        <path d="M121 108H71V158C71 163.523 75.4772 168 81 168H111C116.523 168 121 163.523 121 158V108Z" fill="#F9A8D4"/>
    </svg>
);

// Animation variants for framer-motion style animations (using CSS classes)
const animationVariants = {
  fadeIn: {
    opacity: 0,
    animation: "fadeIn 0.5s ease-in-out forwards"
  },
  slideIn: {
    opacity: 0,
    transform: "translateY(20px)",
    animation: "slideIn 0.5s ease-out forwards"
  },
  scaleIn: {
    opacity: 0,
    transform: "scale(0.95)",
    animation: "scaleIn 0.3s ease-out forwards"
  },
  pulse: {
    animation: "pulse 2s infinite"
  }
};

// --- Authentication Component ---
const LoginScreen = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (err) {
            setError(err.message);
            if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
                try {
                    await createUserWithEmailAndPassword(auth, email, password);
                } catch (createErr) {
                    setError(`Failed to create account: ${createErr.message}`);
                }
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 flex items-center justify-center p-4">
            <style>
                {`
                @keyframes float {
                    0% { transform: translateY(0px); }
                    50% { transform: translateY(-10px); }
                    100% { transform: translateY(0px); }
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes slideIn {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-float {
                    animation: float 6s ease-in-out infinite;
                }
                `}
            </style>
            
            <div className="w-full max-w-md bg-white/80 backdrop-blur-lg rounded-2xl shadow-2xl p-8 transform transition-all duration-500 hover:shadow-2xl"
                 style={animationVariants.slideIn}>
                <div className="flex justify-center mb-6">
                    <div className="animate-float">
                        <BoutiqueIcon size={120} />
                    </div>
                </div>
                <h1 className="text-3xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600 mb-2">NEW FASHION BOUTIQUE</h1>
                <p className="text-center text-gray-600 mb-8">Worker Earnings Management</p>
                <form onSubmit={handleLogin}>
                    <div className="mb-4">
                        <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="email">
                            Owner Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-4 py-3 text-gray-700 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                            placeholder="owner@email.com"
                            required
                        />
                    </div>
                    <div className="mb-6">
                        <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="password">
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-3 text-gray-700 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                            placeholder="********"
                            required
                        />
                    </div>
                    {error && <p className="text-red-500 text-xs italic mb-4 animate-pulse">{error}</p>}
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-3 px-4 rounded-xl focus:outline-none focus:shadow-outline transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 shadow-lg"
                    >
                        {isLoading ? (
                            <span className="flex items-center justify-center">
                                <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></span>
                                Logging In...
                            </span>
                        ) : 'Log In'}
                    </button>
                </form>
            </div>
        </div>
    );
};

// --- Record Form Modal ---
const RecordFormModal = ({ isOpen, onClose, onSave, record, setRecord }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setIsMounted(true);
            setTimeout(() => setIsVisible(true), 10);
        } else {
            setIsVisible(false);
            setTimeout(() => setIsMounted(false), 300);
        }
    }, [isOpen]);

    const isEditing = record && record.id;

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave();
    };

    const handleClose = () => {
        setIsVisible(false);
        setTimeout(() => onClose(), 300);
    };
    
    if (!isMounted) return null;
    
    return (
        <div className={`fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4 transition-opacity duration-300 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
            <div className={`bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl transform transition-transform duration-300 ${isVisible ? 'scale-100' : 'scale-95'}`}>
                <h2 className="text-2xl font-bold mb-4 text-gray-800">{isEditing ? 'Edit Record' : 'Add New Record'}</h2>
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label className="block text-gray-700 text-sm font-bold mb-2">Date</label>
                        <input
                            type="date"
                            value={formatDate(record.date)}
                            onChange={(e) => setRecord({ ...record, date: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label className="block text-gray-700 text-sm font-bold mb-2">Description of Work</label>
                        <textarea
                            rows="3"
                            value={record.description}
                            onChange={(e) => setRecord({ ...record, description: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                            placeholder="e.g., Stitched 5 dresses"
                            required
                        ></textarea>
                    </div>
                    <div className="mb-6">
                        <label className="block text-gray-700 text-sm font-bold mb-2">Amount Earned (₹)</label>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={record.amount}
                            onChange={(e) => setRecord({ ...record, amount: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                            placeholder="e.g., 1500"
                            required
                        />
                    </div>
                    <div className="flex justify-end gap-4">
                        <button 
                            type="button" 
                            onClick={handleClose} 
                            className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded-xl transition-all duration-300 transform hover:scale-[1.02]"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit" 
                            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-2 px-4 rounded-xl transition-all duration-300 transform hover:scale-[1.02] shadow-md"
                        >
                            {isEditing ? 'Update' : 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// --- Worker's Page Component ---
const WorkerPage = ({ worker, onBack }) => {
    const [records, setRecords] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentRecord, setCurrentRecord] = useState({ date: formatDate(new Date()), description: '', amount: '' });
    
    useEffect(() => {
        if (!worker.id) return;
        const recordsColRef = collection(db, Collections.WORKERS, worker.id, Collections.RECORDS);
        const q = query(recordsColRef, orderBy('date', 'desc'));
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedRecords = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setRecords(fetchedRecords);
        });

        return () => unsubscribe();
    }, [worker.id]);

    const handleSaveRecord = async () => {
        if (!currentRecord.description || !currentRecord.amount || !currentRecord.date) {
            alert("Please fill all fields.");
            return;
        }

        const recordToSave = {
            ...currentRecord,
            amount: parseFloat(currentRecord.amount),
            date: Timestamp.fromDate(new Date(currentRecord.date))
        };
        
        try {
            if (currentRecord.id) { // Update existing
                const recordRef = doc(db, Collections.WORKERS, worker.id, Collections.RECORDS, currentRecord.id);
                await updateDoc(recordRef, recordToSave);
            } else { // Add new
                const recordsColRef = collection(db, Collections.WORKERS, worker.id, Collections.RECORDS);
                await addDoc(recordsColRef, recordToSave);
            }
            closeModal();
        } catch (error) {
            console.error("Error saving record:", error);
            alert("Failed to save record.");
        }
    };
    
    const handleDeleteRecord = async (recordId) => {
        if(window.confirm("Are you sure you want to delete this record?")){
            try {
                const recordRef = doc(db, Collections.WORKERS, worker.id, Collections.RECORDS, recordId);
                await deleteDoc(recordRef);
            } catch (error) {
                console.error("Error deleting record: ", error);
                alert("Failed to delete record.");
            }
        }
    };

    const openModalForNew = () => {
        setCurrentRecord({ date: formatDate(new Date()), description: '', amount: '' });
        setIsModalOpen(true);
    };

    const openModalForEdit = (record) => {
        setCurrentRecord({ ...record, date: record.date.toDate() });
        setIsModalOpen(true);
    };
    
    const closeModal = () => setIsModalOpen(false);

    const groupedRecords = useMemo(() => {
        return records.reduce((acc, record) => {
            const month = record.date.toDate().toLocaleString('default', { month: 'long', year: 'numeric' });
            if (!acc[month]) {
                acc[month] = { records: [], total: 0 };
            }
            acc[month].records.push(record);
            acc[month].total += record.amount;
            return acc;
        }, {});
    }, [records]);

    const grandTotal = useMemo(() => {
        return records.reduce((total, record) => total + record.amount, 0);
    }, [records]);

    return (
        <div className="p-4 md:p-6 bg-gradient-to-b from-purple-50 to-pink-50 min-h-screen">
            <style>
                {`
                @keyframes slideInRight {
                    from { opacity: 0; transform: translateX(20px); }
                    to { opacity: 1; transform: translateX(0); }
                }
                .record-item {
                    animation: slideInRight 0.5s ease-out forwards;
                }
                `}
            </style>
            
            <header className="flex items-center justify-between mb-6 bg-white/80 backdrop-blur-md rounded-2xl p-4 shadow-lg sticky top-4 z-10">
                <button onClick={onBack} className="flex items-center gap-2 text-purple-600 hover:text-purple-800 font-semibold transition-colors duration-300 p-2 rounded-lg hover:bg-purple-50">
                    <ArrowLeftIcon />
                    <span className="hidden md:inline">All Workers</span>
                </button>
                <div className="text-center">
                    <h2 className="text-2xl md:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600">{worker.name}'s Records</h2>
                    <p className="text-lg font-semibold text-green-600 mt-1">Overall Total: ₹{grandTotal.toFixed(2)}</p>
                </div>
                <div className="w-24"></div> {/* Spacer */}
            </header>

            <div className="max-w-4xl mx-auto">
                <div className="flex justify-end mb-4">
                    <button onClick={openModalForNew} className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition-all duration-300 transform hover:scale-[1.03]">
                        <PlusIcon />
                        Add Record
                    </button>
                </div>

                <RecordFormModal 
                    isOpen={isModalOpen}
                    onClose={closeModal}
                    onSave={handleSaveRecord}
                    record={currentRecord}
                    setRecord={setCurrentRecord}
                />

                <div className="space-y-8">
                    {Object.entries(groupedRecords).length === 0 ? (
                        <div className="bg-white/80 backdrop-blur-md rounded-2xl p-8 text-center shadow-lg transform transition-all duration-500 hover:shadow-xl">
                            <p className="text-gray-500 text-lg">No records found for {worker.name}. Add one to get started!</p>
                        </div>
                    ) : (
                        Object.entries(groupedRecords).map(([month, { records: monthRecords, total }], index) => (
                            <div key={month} className="bg-white/80 backdrop-blur-md rounded-2xl shadow-lg p-4 md:p-6 transform transition-all duration-500 hover:shadow-xl">
                                <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-200">
                                    <h3 className="text-xl font-bold text-gray-700">{month}</h3>
                                    <p className="text-lg font-semibold text-green-600">Total: ₹{total.toFixed(2)}</p>
                                </div>
                                <div className="space-y-3">
                                    {monthRecords.map((record, idx) => (
                                        <div 
                                            key={record.id} 
                                            className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-center bg-gray-50/50 p-4 rounded-xl record-item transition-all duration-300 hover:bg-purple-50/50"
                                            style={{ animationDelay: `${idx * 0.1}s` }}
                                        >
                                            <p className="md:col-span-2 text-sm font-medium text-gray-600">{formatDate(record.date.toDate())}</p>
                                            <p className="md:col-span-6 text-gray-800">{record.description}</p>
                                            <p className="md:col-span-2 text-right md:text-left font-semibold text-green-600">₹{record.amount.toFixed(2)}</p>
                                            <div className="md:col-span-2 flex justify-end gap-2 mt-2 md:mt-0">
                                                <button 
                                                    onClick={() => openModalForEdit(record)} 
                                                    className="p-2 text-blue-600 hover:bg-blue-100 rounded-full transition-all duration-300 transform hover:scale-110"
                                                >
                                                    <EditIcon />
                                                </button>
                                                <button 
                                                    onClick={() => handleDeleteRecord(record.id)} 
                                                    className="p-2 text-red-600 hover:bg-red-100 rounded-full transition-all duration-300 transform hover:scale-110"
                                                >
                                                    <TrashIcon />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};


// --- Main Dashboard Component ---
const Dashboard = () => {
    const [workers, setWorkers] = useState([]);
    const [newWorkerName, setNewWorkerName] = useState('');
    const [selectedWorker, setSelectedWorker] = useState(null);

    useEffect(() => {
        const workersColRef = collection(db, Collections.WORKERS);
        const q = query(workersColRef, orderBy('name'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setWorkers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });
        return () => unsubscribe();
    }, []);

    const handleAddWorker = async (e) => {
        e.preventDefault();
        if (newWorkerName.trim() === '') return;
        try {
            await addDoc(collection(db, Collections.WORKERS), { name: newWorkerName.trim() });
            setNewWorkerName('');
        } catch (error) {
            console.error("Error adding worker:", error);
            alert("Failed to add worker.");
        }
    };

    if (selectedWorker) {
        return <WorkerPage worker={selectedWorker} onBack={() => setSelectedWorker(null)} />;
    }

    return (
        <div className="p-4 md:p-6 bg-gradient-to-b from-purple-50 to-pink-50 min-h-screen">
            <style>
                {`
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes scaleIn {
                    from { transform: scale(0.95); opacity: 0; }
                    to { transform: scale(1); opacity: 1; }
                }
                .worker-card {
                    animation: scaleIn 0.5s ease-out forwards;
                }
                `}
            </style>
            
            <header className="flex items-center justify-between mb-8 bg-white/80 backdrop-blur-md rounded-2xl p-4 shadow-lg sticky top-4 z-10">
                <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600">Worker Dashboard</h1>
                <button onClick={() => signOut(auth)} className="flex items-center gap-2 text-red-500 hover:text-red-700 font-semibold p-2 rounded-lg hover:bg-red-50 transition-all duration-300">
                    <LogOutIcon />
                    <span className="hidden md:inline">Log Out</span>
                </button>
            </header>
            
            <div className="max-w-4xl mx-auto">
                <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-lg mb-8 transform transition-all duration-500 hover:shadow-xl">
                    <h2 className="text-xl font-bold text-gray-700 mb-4">Add New Worker</h2>
                    <form onSubmit={handleAddWorker} className="flex flex-col sm:flex-row gap-4">
                        <input
                            type="text"
                            value={newWorkerName}
                            onChange={(e) => setNewWorkerName(e.target.value)}
                            placeholder="Enter worker's name"
                            className="flex-grow px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                        />
                        <button type="submit" className="flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition-all duration-300 transform hover:scale-[1.03]">
                            <UserPlusIcon />
                            Add Worker
                        </button>
                    </form>
                </div>

                <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-lg transform transition-all duration-500 hover:shadow-xl">
                    <h2 className="text-xl font-bold text-gray-700 mb-4">Select a Worker</h2>
                    {workers.length === 0 ? (
                         <p className="text-center text-gray-500 mt-4">No workers found. Add one above to get started!</p>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                            {workers.map((worker, index) => (
                                <button
                                    key={worker.id}
                                    onClick={() => setSelectedWorker(worker)}
                                    className="p-4 border border-gray-200 rounded-2xl text-center font-semibold text-gray-700 bg-white/50 backdrop-blur-sm worker-card transition-all duration-500 hover:bg-gradient-to-br hover:from-purple-100 hover:to-pink-100 hover:border-purple-300 hover:shadow-lg hover:scale-[1.03]"
                                    style={{ animationDelay: `${index * 0.1}s` }}
                                >
                                    {worker.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};


// --- App Component ---
export default function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 flex items-center justify-center">
                <div className="flex items-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                    <p className="ml-4 text-lg font-semibold text-gray-600">Loading Application...</p>
                </div>
            </div>
        );
    }
    
    return (
        <div className="min-h-screen font-sans">
            {user ? <Dashboard /> : <LoginScreen />}
        </div>
    );
}