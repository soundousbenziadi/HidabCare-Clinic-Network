import { BrowserRouter, Routes, Route } from "react-router-dom";
import LabDemo from "./features/lab/LabPages";
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/lab" element={<LabDemo />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
