import './App.css'
import NavBar from "./components/NavBar.jsx";
import {Routes, Route} from 'react-router-dom'
import Home from './pages/home.jsx'
import {ConnectionStateProvider} from "./ConnectionStateContext.jsx";
import Play from "./pages/play.jsx";
import Leaderboard from "./pages/leaderboard.jsx";

function App() {

    return (
        <main>
            <ConnectionStateProvider>
                <NavBar/>
                <Routes>
                    <Route path="/" element={<Home/>}/>
                    <Route path="/play" element={<Play/>}/>
                    <Route path="/leaderboard" element={<Leaderboard/>}/>
                </Routes>
            </ConnectionStateProvider>
        </main>
    )
}

export default App
