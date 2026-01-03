import { Routes, Route } from "react-router-dom";
import Home from "@/pages/Home";
import Debounce from "@/pages/Debounce";

function App() {
  return (
    <Routes>
      <Route path="/compare" element={<Home />} />
      <Route path="/debounce" element={<Debounce />} />
    </Routes>
  );
}

export default App;
