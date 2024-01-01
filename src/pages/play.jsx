import MessageBox from "../components/MessageBox.jsx";
import LeaveRoom from "../components/LeaveRoom.jsx";
import PencilTool from "../components/canvas/PencilTool.jsx";
import Container from "../components/proCanvas/container.jsx";

const Play = () => {
    return (
        <main className="container mx-auto flex">
            {/*<PencilTool/>*/}
            <Container />
            <MessageBox/>
        </main>
    )
}
export default Play
