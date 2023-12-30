import './App.css'
import NavBar from "./components/NavBar.jsx";
import {Routes, Route} from 'react-router-dom'
import Home from './pages/Home.jsx'
import {ConnectionStateProvider} from "./ConnectionStateContext.jsx";

function App() {

    return (
        <main>
            <ConnectionStateProvider>
                <NavBar/>
                <Routes>
                    <Route path="/" element={<Home/>}/>
                    <Route path="/play" element={<h1> Game </h1>}/>
                </Routes>
            </ConnectionStateProvider>
        </main>
    )
}

export default App
