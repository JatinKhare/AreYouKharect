import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import QuestionBank from './pages/QuestionBank';
import QuestionForm from './pages/QuestionForm';
import SessionsList from './pages/SessionsList';
import SessionForm from './pages/SessionForm';
import SessionHost from './pages/SessionHost';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/bank" replace />} />
        <Route path="/bank" element={<QuestionBank />} />
        <Route path="/bank/new" element={<QuestionForm />} />
        <Route path="/bank/:id/edit" element={<QuestionForm />} />
        <Route path="/sessions" element={<SessionsList />} />
        <Route path="/sessions/new" element={<SessionForm />} />
        <Route path="/sessions/:id" element={<SessionHost />} />
      </Routes>
    </Layout>
  );
}

export default App;
