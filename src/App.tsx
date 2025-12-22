import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import DeckDetail from './pages/DeckDetail';
import StudySession from './pages/StudySession';
import Settings from './pages/Settings';
import Login from './pages/Login';
import ProfilePage from './pages/ProfilePage';

import { useEffect } from 'react';
import { SyncManager } from './lib/sync';
import { supabase } from './lib/supabase';
import { useTranslation } from 'react-i18next';

function App() {
    const { i18n } = useTranslation();

    useEffect(() => {
        SyncManager.init();

        // Load User Language Preference
        supabase.auth.getUser().then(({ data }) => {
            if (data.user) {
                supabase
                    .from('profiles')
                    .select('app_language')
                    .eq('id', data.user.id)
                    .single()
                    .then(({ data: profile }) => {
                        if (profile) {
                            const p = profile as any;
                            if (p.app_language) {
                                i18n.changeLanguage(p.app_language);
                            }
                        }
                    });
            }
        });
    }, [i18n]);

    return (
        <BrowserRouter>
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/deck/:id" element={<DeckDetail />} />
                    <Route path="/study/:deckId" element={<StudySession />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                </Routes>
            </div>
        </BrowserRouter>
    );
}

export default App;
