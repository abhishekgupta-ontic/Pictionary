import MessageBox from "../components/MessageBox.jsx";
import LeaveRoom from "../components/LeaveRoom.jsx";
import PencilTool from "../components/canvas/PencilTool.jsx";

const Play = () => {
    return (
        <main>
            <PencilTool />
            <MessageBox />
            <LeaveRoom />
        </main>
    )
}
export default Play
