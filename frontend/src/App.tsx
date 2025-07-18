import { Routes, Route, Link } from 'react-router-dom';
import './App.css';
import HomePage from './pages/HomePage';
import RoomPage from './pages/RoomPage';
import { MainLayout } from './components/MainLayout';

function App() {
  return (
    <>
      <main className="p-4">
        <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/room" element={<RoomPage />} />
            </Route>
        </Routes>
      </main>
    </>
  );
}

export default App;
